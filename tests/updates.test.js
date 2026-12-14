import { createServer } from 'node:net'
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID, generateKeyPairSync, sign } from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { WebSocket } from 'ws'
import { once } from 'node:events'
import { openStore, root } from '../server/db.js'
import { platform } from '../server/app.js'
import { execute } from '../server/runtime.js'
import { bind, installSigned } from '../server/packages.js'
import { verifyRelease } from '../server/preflight.js'
import { advance, transition, plan, admit } from '../server/operations.js'

const local = { gameOrigin: 'http://localhost:14682' }
const make = (
  id,
  version,
  worker = `const {op,state,seats}=globalThis.nanInput
 const n=op==='setup'?0:state.n+Number(op==='act')
 console.log(JSON.stringify({state:{n},views:[null,...seats].map(()=>({n})),out:{}}))`,
) => ({
  format: 1,
  manifest: { id, version, name: id, description: '测试', genre: '工具', driver: id + '-v1', sdk: 1 },
  worker,
  contract: { min: 1, max: 2, view: {}, action: {} },
  files: { 'index.html': '<html><head></head><body></body></html>', 'client.js': 'void 0' },
  compatibility: { saveSchema: 1, reads: [1] },
})
function author(db, id) {
  const { privateKey, publicKey } = generateKeyPairSync('ed25519')
  bind(db, id, publicKey.export({ format: 'pem', type: 'spki' }))
  return (p) => {
    const bytes = Buffer.from(JSON.stringify(p))
    installSigned(db, id, bytes, sign(null, bytes, privateKey).toString('base64'))
  }
}
const version = '1.0.0'
const later = '1.1.0'
const alpha = { id: 'alpha', version },
  beta = { id: 'beta', version }
const path = () => join(mkdtempSync(join(tmpdir(), 'nan-ops-')), 'test.db')
const activate = async (db, id) => {
  await verifyRelease(db, id, version, local)
  transition(db, id, 'promote', { version, revision: 0 })
}
test('候选失败不影响旧版。维护限时、重启恢复、请求幂等和回退隔离', async (t) => {
  const file = path()
  let db = openStore(file)
  t.after(() => db.db.close())
  const stage = author(db, 'alpha')
  stage(make('alpha', version))
  assert.throws(() => transition(db, 'alpha', 'promote', { version, revision: 0 }), { code: 'NOT_VERIFIED' })
  await activate(db, 'alpha')
  stage(make('alpha', '1.0.1', 'throw Error()'))
  await assert.rejects(verifyRelease(db, 'alpha', '1.0.1', local), { code: 'RULE_UNAVAILABLE' })
  assert.equal(plan(db, 'alpha').current, version)
  stage(make('alpha', later))
  await verifyRelease(db, 'alpha', later, local)
  db.run("INSERT INTO release_site VALUES(1,'https://game.invalid')")
  const host = process.env.NAN_GAME_ORIGIN
  process.env.NAN_GAME_ORIGIN = 'http://localhost'
  try {
    await assert.rejects(verifyRelease(db, 'alpha', later), { code: 'BAD_HOST' })
  } finally {
    if (host) process.env.NAN_GAME_ORIGIN = host
    else delete process.env.NAN_GAME_ORIGIN
  }
  const cmd = { version: later, revision: 1, seconds: 10, request: 'job-1', now: 1000 }
  const ack = transition(db, 'alpha', 'maintain', cmd)
  assert.deepEqual(transition(db, 'alpha', 'maintain', cmd), ack)
  assert.throws(() => transition(db, 'alpha', 'maintain', { ...cmd, notice: 'x' }), { code: 'ID_REUSED' })
  assert.throws(() => admit(db, 'alpha', { now: 10500 }), { code: 'GAME_DRAINING' })
  admit(db, 'alpha', { now: 10500, continuing: true })
  assert.throws(() => admit(db, 'alpha', { now: 11000, continuing: true }), { code: 'GAME_MAINTENANCE' })
  db.db.close()
  db = openStore(file)
  advance(db, 12000)
  assert.equal(plan(db, 'alpha').mode, 'maintenance')
  assert.throws(() => transition(db, 'alpha', 'promote', { version: later, revision: 2 }), {
    code: 'STALE_DEPLOYMENT',
  })
  transition(db, 'alpha', 'promote', { version: later, revision: 3 })
  assert.equal(plan(db, 'alpha').current, later)
  transition(db, 'alpha', 'maintain', { revision: 4 })
  transition(db, 'alpha', 'rollback', { revision: 5, version })
  assert.equal(plan(db, 'alpha').current, version)
  transition(db, 'alpha', 'maintain', { revision: 6 })
  transition(db, 'alpha', 'offline', { revision: 7 })
  assert.throws(() => admit(db, 'alpha'), { code: 'GAME_OFFLINE' })
})
test('同一进程热上架与维护。清理等待房和活动局，阻断旧控制、邀请、在途动作，另一游戏继续', async (t) => {
  let release, entered
  const waiting = new Promise((resolve) => {
    entered = resolve
  })
  const blocked = new Promise((resolve) => {
    release = resolve
  })
  const slots = [createServer(), createServer()]
  const [port, gamePort] = await Promise.all(
    slots.map(async (s) => {
      s.listen(0, '127.0.0.1')
      await once(s, 'listening')
      return s.address().port
    }),
  )
  slots.forEach((s) => s.close())
  const app = platform({
    path: path(),
    port,
    gamePort,
    runtime: {
      run: async (w, req, opts) => {
        if (req.action?.hold) {
          entered()
          await blocked
        }
        return execute(w, req, opts)
      },
    },
  })
  const db = app.db
  await app.start()
  t.after(async () => {
    release()
    await app.close()
  })
  const stage = author(db, 'alpha')
  stage(make('alpha', version))
  const status = () => fetch(app.origin + '/api/v1/games/status').then((r) => r.json())
  assert.deepEqual(await status(), { games: [] })
  await activate(db, 'alpha')
  author(db, 'beta')(make('beta', version))
  await activate(db, 'beta')
  assert.equal((await status()).games.length, 2)
  const player = async (login) => {
    let cookie = ''
    const request = async (op, body = {}, expected = 200) => {
      const res = await fetch(app.origin + '/api/v1/' + op, {
        headers: { origin: app.origin, cookie, 'content-type': 'application/json' },
        ...(op === 'state' ? {} : { method: 'POST', body: JSON.stringify(body) }),
      })
      if (res.headers.has('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0]
      const data = await res.json()
      assert.equal(res.status, expected, op + ' ' + JSON.stringify(data).slice(0, 130))
      return data
    }
    await request('register', { login, password: 'TestOnly1234', name: login })
    request.room = async () => (await request('state')).room
    request.guard = async () => {
      const r = await request.room()
      return { roomId: r.id, revision: r.revision }
    }
    request.socket = (match) =>
      new WebSocket(app.origin.replace('http', 'ws') + '/api/v1/live?match=' + match, {
        headers: { origin: app.origin, cookie },
      })
    return request
  }
  const a = await player('alpha'),
    b = await player('beta'),
    c = await player('gamma'),
    d = await player('delta')
  const start = async (p, game) => {
    await p('rooms/create', { game })
    await p('rooms/ready', { ...(await p.guard()), ready: true })
    const match = await p('rooms/start', await p.guard())
    return { ...match, ...(await p('matches/claim', match)) }
  }
  const ma = await start(a, alpha),
    mb = await start(b, beta)
  const act = (m, window, action = {}) => ({ ...m, window, commandId: randomUUID(), action })
  const { roomId } = await c('rooms/create', { game: alpha })
  await c('rooms/chat', { roomId, text: '一起玩' })
  const link = await c('rooms/invite', { roomId })
  const before = await c.room()
  const initial = act(ma, 1)
  const receipt = await a('matches/act', initial)
  await a('saves/write', { ...ma, slot: 'ui', revision: 0, data: { v: 1 } })
  stage(make('alpha', later))
  const incompatible = '1.2.0'
  stage({ ...make('alpha', incompatible), compatibility: { saveSchema: 2, reads: [2] } })
  await verifyRelease(db, 'alpha', incompatible, local)
  assert.throws(() => transition(db, 'alpha', 'maintain', { version: incompatible, revision: 1 }), {
    code: 'SAVE_REVIEW',
  })
  assert.equal(plan(db, 'alpha').mode, 'online')
  const next = plan(db, 'alpha').releases.find((x) => x.version === later)
  assert.equal(next.exposed, null)
  assert.equal((await status()).games.find((g) => g.id === 'alpha').game.version, version)
  await verifyRelease(db, 'alpha', later, local)
  const sa = a.socket(ma.matchId),
    sb = b.socket(mb.matchId)
  const seenA = [],
    seenB = []
  sa.on('message', (raw) => seenA.push(JSON.parse(raw)))
  sb.on('message', (raw) => seenB.push(JSON.parse(raw)))
  await Promise.all([once(sa, 'open'), once(sb, 'open')])
  const command = act(ma, 2, { hold: true })
  const inflight = a('matches/act', command, 410)
  await waiting
  transition(db, 'alpha', 'maintain', { version: later, revision: 1, seconds: 60 })
  assert.equal((await d('rooms/create', { game: alpha }, 409)).error.code, 'GAME_DRAINING')
  await d('invites/accept', { token: link.token }, 409)
  await d('rooms/apply', { code: before.code }, 409)
  assert.equal((await a('matches/view', ma)).data.n, 1)
  await a('matches/act', act(ma, 2))
  await b('matches/act', act(mb, 1))
  advance(db, Date.now() + 61000, 1)
  assert.throws(() => transition(db, 'alpha', 'promote', { version: later, revision: 3 }), {
    code: 'ROOMS_PENDING',
  })
  advance(db)
  assert.equal(plan(db, 'alpha').cleaned, 2)
  await d('rooms/create', { game: alpha }, 503)
  assert.equal((await d('invites/accept', { token: link.token }, 404)).error.code, 'INVITE_INVALID')
  const room = await c.room()
  assert.equal(room.id, before.id)
  assert.equal(room.host, before.host)
  assert.equal(room.messages[0].text, '一起玩')
  assert.equal(room.game, null)
  assert.equal(room.members[0].seat, null)
  const saved = await a.room()
  assert.equal(saved.matchId, null)
  assert.equal(plan(db, 'alpha').saves, 1)
  assert.equal(
    db.one('SELECT termination FROM matches WHERE id=?', ma.matchId).termination,
    'GAME_MAINTENANCE',
  )
  assert.equal(db.one('SELECT controller FROM participants WHERE match=?', ma.matchId).controller, null)
  assert.deepEqual(await a('matches/receipt', { matchId: ma.matchId, commandId: initial.commandId }), receipt)
  assert.equal((await a('state')).history[0].score, null)
  await b('matches/act', act(mb, 2))
  transition(db, 'alpha', 'promote', { version: later, revision: 3 })
  release()
  assert.equal((await inflight).error.code, 'MATCH_RELEASED')
  await a('matches/view', ma, 410)
  await a('matches/claim', { matchId: ma.matchId }, 410)
  await a('matches/receipt', { matchId: ma.matchId, commandId: command.commandId }, 404)
  await d('rooms/create', { game: alpha }, 409)
  await d('rooms/create', { game: { ...alpha, version: later } })
  assert.equal((await b('matches/view', mb)).data.n, 2)
  assert.equal((await b.room()).matchId, mb.matchId)
  for (let i = 0; i < 25 && !seenA.some((e) => e.type === 'catalog' && e.revision === 4); i++)
    await new Promise((r) => setTimeout(r, 100))
  assert.ok(seenA.some((e) => e.type === 'catalog' && e.revision === 4))
  assert.ok(!seenB.some((e) => e.type === 'catalog' && e.gameId === 'alpha'))
  sa.close()
  sb.close()
  assert.deepEqual(db.all('PRAGMA foreign_key_check'), [])
})
test('操作端签名暂存、首发、原版继续运行、更新及重试，禁止跳过维护', (t) => {
  const file = path(),
    db = openStore(file)
  t.after(() => db.db.close())
  const { publicKey, privateKey } = generateKeyPairSync('ed25519')
  bind(db, 'alpha', publicKey.export({ format: 'pem', type: 'spki' }))
  const command = (args, success = true) => {
    const r = spawnSync(process.execPath, ['tools/admin.js', args[0], 'alpha', ...args.slice(1)], {
      cwd: root,
      env: {
        ...process.env,
        NAN_DB: file,
        NAN_GAME_ORIGIN: 'http://localhost:4311',
        NAN_ORIGIN: 'http://127.0.0.1:4310',
      },
      encoding: 'utf8',
    })
    if (!success) {
      assert.notEqual(r.status, 0)
      return r.stderr
    }
    assert.equal(r.status, 0, r.stderr)
    return JSON.parse(r.stdout)
  }
  const stage = (v) => {
    const bytes = Buffer.from(JSON.stringify(make('alpha', v)))
    writeFileSync(file + '.json', bytes)
    writeFileSync(file + '.sig', sign(null, bytes, privateKey).toString('base64'))
    return command(['stage', file + '.json', file + '.sig'])
  }
  assert.equal(stage(version).mode, 'offline')
  command(['promote', version, '0'])
  assert.equal(stage(later).current, version)
  assert.match(command(['promote', later, '1'], false), /NEED_MAINTENANCE/)
  assert.match(command(['activate', later], false), /activate/)
  command(['maintain', later, '1', '0', '升级', '--request=m1'])
  const args = ['promote', later, '2', '--request=p1']
  assert.deepEqual(command(args), command(args))
  assert.equal(command(['plan']).current, later)
})
