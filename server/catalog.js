import { admit, record } from './operations.js'
import { fileKey } from '../sdk/resource-pack.mjs'
import { manifest } from './schema.js'
import { ensure, hash } from './security.js'

export function driverFor(db, name) {
  const engine = db.one('SELECT worker,contract FROM templates WHERE name=?', name)
  ensure(engine, 'DRIVER_MISSING', '此公共规则模板未安装', 503)
  return { ...engine, contract: JSON.parse(engine.contract) }
}
export function templates(db) {
  return db
    .all('SELECT name,contract FROM templates ORDER BY name')
    .map(({ name, contract }) => ({ id: name, ...JSON.parse(contract) }))
}
export function publish(db, input, { author = null, bundle = null } = {}) {
  const m = manifest.parse(input)
  const owner = db.one('SELECT author FROM game_owners WHERE game=?', m.id)
  ensure(
    !db.one('SELECT 1 FROM publisher_keys WHERE game=?', m.id),
    'NOT_OWNER',
    '该标识已保留给独立工程',
    403,
  )
  if (author) {
    ensure(
      (m.entry || bundle) &&
        (owner ? owner.author === author : !db.one('SELECT 1 FROM releases WHERE game=?', m.id)),
      'NOT_OWNER',
      '游戏标识已被占用',
      403,
    )
    db.run('INSERT OR IGNORE INTO game_owners VALUES(?,?)', m.id, author)
  } else ensure(!owner, 'NOT_OWNER', '请由原作者提交版本', 403)
  const { worker, contract } = driverFor(db, m.driver)
  return install(db, { manifest: m, worker, contract, files: bundle ? JSON.parse(bundle) : null })
}
// Called only inside an operator transaction. Seeds are pinned and cannot override a later version.
export function install(
  db,
  { manifest: m, worker, contract, files, resources, compatibility },
  { seed = false, legacyHash } = {},
) {
  const { id, version } = m
  const prior = db.one('SELECT * FROM releases WHERE game=? AND version=?', id, version)
  const body = files ? JSON.stringify(files) : null
  const assets = resources ? JSON.stringify(resources) : ''
  const bundleId = body ? hash(JSON.stringify(m) + body + assets).slice(0, 32) : undefined
  const text = JSON.stringify({
    ...m,
    minPlayers: contract.min,
    maxPlayers: contract.max,
    bundleId,
    resourceFormat: resources?.format,
  })
  const spec = JSON.stringify(contract)
  const digest = fingerprint(text, body, worker, spec, compatibility)
  if (prior?.digest === digest) return
  if (prior) {
    ensure(
      seed &&
        legacyHash &&
        !db.one('SELECT 1 FROM engines WHERE game=? AND version=?', id, version) &&
        prior.digest === hash(prior.manifest + '|' + legacyHash) &&
        !db.one('SELECT 1 FROM game_owners WHERE game=?', id),
      'IMMUTABLE',
      '已发布版本不可覆盖，请更换版本号',
    )
    db.run('UPDATE releases SET manifest=?,digest=? WHERE game=? AND version=?', text, digest, id, version)
  } else {
    const active =
      seed &&
      !db.one('SELECT 1 FROM releases WHERE game=?', id) &&
      !db.one('SELECT 1 FROM game_ops WHERE game=?', id)
    if (active) db.run('UPDATE releases SET active=0 WHERE game=?', id)
    db.run('INSERT INTO releases VALUES(?,?,?,?,?,?)', id, version, text, digest, Number(active), Date.now())
  }
  if (body) db.run('INSERT INTO bundles VALUES(?,?,?,?)', bundleId, id, version, body)
  db.run('INSERT INTO engines(game,version,worker,contract) VALUES(?,?,?,?)', id, version, worker, spec)
  if (resources) {
    db.run('INSERT INTO resource_packs VALUES(?,?)', bundleId, assets)
    const addObject = db.db.prepare('INSERT OR IGNORE INTO resource_objects VALUES(?,?,?)')
    for (const e of resources.entries) addObject.run(id, fileKey(e), e.bytes)
  }
  db.run(
    'INSERT OR IGNORE INTO game_ops(game,mode,revision) VALUES(?,?,?)',
    id,
    seed ? 'online' : 'offline',
    seed ? 1 : 0,
  )
  db.run(
    'INSERT OR REPLACE INTO release_checks(game,version,digest,compatibility,exposed) VALUES(?,?,?,?,?)',
    id,
    version,
    digest,
    compatibility ? JSON.stringify(compatibility) : null,
    seed ? Date.now() : null,
  )
  const cover = resources?.entries.find((e) => e.path === 'boot/cover.webp')
  if (cover) db.run('UPDATE release_checks SET cover=? WHERE game=? AND version=?', cover.sha256, id, version)
  record(db, id, seed ? 'seed' : 'stage', { version, digest })
  if (seed) db.run('INSERT INTO templates VALUES(?,?,?)', m.driver, worker, spec)
}
export function release(db, id, version, active = false) {
  const r = db.one('SELECT * FROM releases WHERE game=? AND version=?', id, version)
  if (active && r) admit(db, id)
  if (active && r && !r.active) ensure(false, 'RELEASE_CHANGED', '游戏已更新，请重新选择')
  ensure(r && (!active || r.active), 'RELEASE_UNAVAILABLE', '游戏版本不可用，请重新选择', 404)
  return JSON.parse(r.manifest)
}
export function fingerprint(text, body, worker, spec, compatibility) {
  const parts = [text, body, worker, spec]
  if (compatibility) parts.push(compatibility)
  return hash(JSON.stringify(parts))
}
