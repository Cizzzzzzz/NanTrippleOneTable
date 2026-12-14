import { verify } from 'node:crypto'
import { readFileSync, writeFileSync, mkdtempSync, existsSync, rmSync, copyFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { fileKey, validatePack } from '../../sdk/resource-pack.mjs'
import { plan, switchIdle } from '../../server/operations.js'
import { installSigned, packet } from '../../server/packages.js'
import { verifyRelease } from '../../server/preflight.js'
import { ensure, hash } from '../../server/security.js'
import { bundle, newer } from './channel.js'

const minute = 60000
function accept(db, { data, digest }) {
  db.transaction(() => {
    const old = db.one('SELECT * FROM delivery_channel')
    ensure(
      !old ||
        old.generation < data.generation ||
        (old.generation === data.generation && old.digest === digest),
      'OLD_INDEX',
      '版本清单倒退或同代替换',
    )
    db.run('INSERT OR REPLACE INTO delivery_channel VALUES(1,?,?,?)', data.generation, digest, Date.now())
  })
}
function current(db, id) {
  return db.one('SELECT version,digest FROM releases WHERE game=? AND active=1', id)
}
function job(db, g, state, detail = '', delay = null) {
  const now = Date.now()
  db.run(
    'INSERT OR REPLACE INTO delivery_jobs VALUES(?,?,?,?,?,?,?)',
    g.id,
    g.generation,
    g.version,
    state,
    now,
    delay === null ? null : now + delay,
    detail,
  )
  console.log('delivery', g.id, g.version, state, detail)
}
export function due(db, now = Date.now()) {
  const ids = new Set(db.all('SELECT game FROM delivery_requests WHERE pending=1').map((x) => x.game))
  for (const { game, state } of db.all('SELECT game,state FROM delivery_jobs WHERE retry<=?', now)) {
    if (state === 'waiting') {
      const p = plan(db, game)
      if (p.rooms || p.matches) continue
    }
    ids.add(game)
  }
  return ids
}
async function stage(db, g, download) {
  const id = g.id
  const trust = db.one('SELECT public_key FROM publisher_keys WHERE game=?', id)
  ensure(trust, 'NOT_BOUND', '请先绑定项目')
  const bytes = await download(g.sha256, 2097152)
  ensure(
    hash(bytes) === g.sha256 && verify(null, bytes, trust.public_key, Buffer.from(g.signature, 'base64')),
    'BAD_SIGNATURE',
    '游戏签名错误',
  )
  const data = packet.parse(JSON.parse(bytes))
  ensure(
    data.manifest.id === id &&
      data.manifest.version === g.version &&
      data.compatibility &&
      bundle(data) === g.bundleId,
    'BAD_CANDIDATE',
    '候选与授权不符',
  )
  const dir = mkdtempSync(join(tmpdir(), 'nan-release-'))
  try {
    if (data.resources) {
      validatePack(data.resources)
      for (const e of data.resources.entries) {
        const name = fileKey(e),
          from = join(db.resourceRoot, id, name),
          to = join(dir, name)
        if (existsSync(to)) continue
        if (existsSync(from) && hash(readFileSync(from)) === e.sha256) copyFileSync(from, to)
        else {
          const media = await download(e.sha256, e.bytes)
          ensure(media.length === e.bytes && hash(media) === e.sha256, 'BAD_RESOURCE', '资源损坏')
          writeFileSync(to, media, { flag: 'wx' })
        }
      }
    }
    installSigned(db, id, bytes, g.signature, dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}
async function finish(db, g, io, result) {
  const p = plan(db, g.id)
  ensure(
    p.mode === 'online' && p.current === g.version && p.revision === result.revision,
    'STALE_DEPLOYMENT',
    '已被其他操作替换',
  )
  if (await io.healthy(g.id, g.version, g.bundleId)) return job(db, g, 'online')
  // Never clear a room or bypass the save compatibility gate during recovery.
  if (g.previous) {
    try {
      const old = await io.verify(db, g.id, g.previous)
      switchIdle(
        db,
        g.id,
        {
          version: g.previous,
          revision: result.revision,
          request: 'auto-' + g.generation + '-back',
          rollback: true,
        },
        () => job(db, g, 'rolled-back', 'POST_CHECK'),
      )
      if (!(await io.healthy(g.id, g.previous, old.bundleId))) job(db, g, 'manual', 'ROLLBACK_HEALTH')
      return
    } catch (e) {
      return job(db, g, 'manual', e.code || 'ROLLBACK_BLOCKED')
    }
  }
  job(db, g, 'manual', 'FIRST_HEALTH')
}
async function one(db, g, io) {
  const id = g.id,
    active = current(db, id)
  const last = db.one('SELECT * FROM delivery_jobs WHERE game=?', id)
  ensure(!last || last.generation <= g.generation, 'OLD_TARGET', '旧授权')
  if (g.policy === 'observe') {
    const match = active?.version === g.version && active.digest === g.digest
    return job(db, g, match ? 'current' : 'manual', match ? '' : 'BASELINE_DRIFT')
  }
  const request = 'auto-' + g.generation
  const prior = db.one('SELECT details FROM deployment_events WHERE game=? AND request=?', id, request)
  if (prior) {
    if (last?.generation === g.generation && ['rolled-back', 'manual'].includes(last.state)) return
    const { result } = JSON.parse(prior.details)
    if (result.version !== g.version || active?.version !== g.version)
      return job(db, g, 'manual', 'SUPERSEDED')
    if (last?.state === 'online' && last.generation === g.generation) return job(db, g, 'online')
    return finish(db, g, io, result)
  }
  if (g.expires <= Date.now()) return job(db, g, 'manual', 'EXPIRED')
  const op = db.one('SELECT * FROM game_ops WHERE game=?', id)
  ensure(
    (active?.version ?? null) === g.previous &&
      (op?.revision ?? 0) === g.revision &&
      (g.previous
        ? op?.mode === 'online' && newer(g.version, g.previous)
        : g.revision === 0 && (!op || op.mode === 'offline')),
    'STALE_DEPLOYMENT',
    '需重新审批',
  )
  job(db, g, 'staging', '', 5 * minute)
  await stage(db, g, io.download)
  const p = plan(db, id)
  if (p.rooms || p.matches) return job(db, g, 'waiting', 'ROOMS_PENDING', minute)
  try {
    await io.verify(db, id, g.version)
  } catch (e) {
    if (e.code !== 'BAD_HOST' || !io.certificate) throw e
    await io.certificate(g)
    return job(db, g, 'certificate', 'BAD_HOST', 2 * minute)
  }
  ensure(!g.previous || (await io.healthy(id, g.previous)), 'PRE_CHECK', '现网健康检查失败')
  ensure(g.expires > Date.now(), 'EXPIRED', '授权过期')
  const result = switchIdle(db, id, { version: g.version, revision: g.revision, request }, () =>
    job(db, g, 'checking', '', minute),
  )
  return finish(db, g, io, result)
}
export async function synchronize(db, snapshot, io, only = null) {
  accept(db, snapshot)
  const requested = db.all('SELECT game,issued FROM delivery_requests WHERE pending=1')
  const targets = snapshot.data.games.filter((g) => !only || only.has(g.id))
  let failures = 0
  for (const g of targets) {
    try {
      await one(db, g, { verify: verifyRelease, ...io })
    } catch (e) {
      const code = String(e.code || 'INVALID')
        .replace(/[^A-Z0-9_]/g, '')
        .slice(0, 50)
      if (code === 'ROOMS_PENDING') job(db, g, 'waiting', code, minute)
      else if (code !== 'OLD_TARGET')
        job(
          db,
          g,
          ['PRE_CHECK', 'NETWORK'].includes(code) ? 'retry' : 'manual',
          code,
          ['PRE_CHECK', 'NETWORK'].includes(code) ? 15 * minute : null,
        )
      console.error('delivery failed', g.id, code)
    }
    if (
      ['manual', 'retry', 'rolled-back'].includes(
        db.one('SELECT state FROM delivery_jobs WHERE game=?', g.id)?.state,
      )
    )
      failures++
  }
  for (const { game, issued } of requested) {
    if (only && !only.has(game)) continue
    if (!targets.some((g) => g.id === game))
      job(
        db,
        { id: game, version: current(db, game)?.version ?? '0.0.0', generation: snapshot.data.generation },
        'manual',
        'NO_APPROVAL',
      )
    db.run('UPDATE delivery_requests SET pending=0 WHERE game=? AND issued=?', game, issued)
  }
  return { generation: snapshot.data.generation, checked: targets.length, failures }
}
