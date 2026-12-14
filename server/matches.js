import { admit } from './operations.js'
import { ensure, uid, hash, subject } from './security.js'
import { release } from './catalog.js'

function validateState(data) {
  const s = JSON.stringify(data)
  ensure(s && Buffer.byteLength(s) <= 512 * 1024, 'STATE_LIMIT', '局面数据过大', 413)
  return s
}

// Views are stored in the same transaction as state. A suspended release stays readable.
function projections(db, compute, game, m, seats) {
  if (m.views !== null) return JSON.parse(m.views)
  const { views } = compute(game, { op: 'project', state: JSON.parse(m.state), seats })
  db.run('UPDATE matches SET views=? WHERE id=?', JSON.stringify(views), m.id)
  return views
}

function canonical(data) {
  if (Array.isArray(data)) return data.map(canonical)
  if (data && typeof data === 'object')
    return Object.fromEntries(
      Object.keys(data)
        .sort()
        .map((k) => [k, canonical(data[k])]),
    )
  return data
}

export function startMatch({ db, room, now, compute }) {
  ensure(room.game, 'NO_GAME', '请先选择游戏')
  const game = release(db, room.game, room.version, true)
  const players = db.all('SELECT * FROM members WHERE room=? AND seat IS NOT NULL ORDER BY seat', room.id)
  ensure(
    players.length >= game.minPlayers && players.length <= game.maxPlayers,
    'PLAYER_COUNT',
    '请检查入座人数',
  )
  ensure(
    players.every((p) => p.ready),
    'NOT_READY',
    '请所有入座玩家准备',
  )
  const id = uid()
  const { state, views } = compute(game, { op: 'setup', seats: players.map((p) => p.seat) })
  db.run(
    'INSERT INTO matches(id,room,game,version,state,views,created) VALUES(?,?,?,?,?,?,?)',
    id,
    room.id,
    game.id,
    game.version,
    validateState(state),
    JSON.stringify(views),
    now,
  )
  for (const p of players) db.run('INSERT INTO participants(match,uid,seat) VALUES(?,?,?)', id, p.uid, p.seat)
  return { matchId: id }
}
export function finish(db, m, reason, now) {
  ensure(
    db.run('UPDATE matches SET ended=?,reason=? WHERE id=? AND ended IS NULL', now, reason, m.id).changes,
    'ENDED',
    '对局已经结束',
  )
  db.run('UPDATE members SET ready=0 WHERE room=?', m.room)
  db.run('UPDATE rooms SET updated=max(updated+1,?) WHERE id=?', now, m.room)
}

export function matchCall({ db, op, b, user, key, now, room, notify, compute }) {
  const m = db.one('SELECT * FROM matches WHERE id=?', b.matchId)
  ensure(m && room?.id === m.room, 'NO_MATCH', '当前房间没有该对局', 404)
  const game = release(db, m.game, m.version)
  const p = db.one('SELECT * FROM participants WHERE uid=? AND match=?', user, m.id)
  if (op !== 'matches/receipt') {
    ensure(!m.termination, 'MATCH_RELEASED', '旧对局已因维护结束，请返回好友房', 410)
    admit(db, m.game, { continuing: !!p && !m.ended, now })
  }
  const controls = !!(p && p.session === key && p.controller && b.controller === p.controller)
  if (op === 'matches/view') {
    // Spectators joining mid-match never inherit a former player's seat.
    const asActor = (a) => ({
      id: subject(game.id, a.id),
      name: a.name,
      avatar: a.avatar,
      seat: a.seat ?? null,
    })
    const me = asActor({ ...db.one('SELECT id,name,avatar FROM users WHERE id=?', user), seat: p?.seat })
    const rows = db.all(
      'SELECT users.id,name,avatar,seat,score FROM participants JOIN users ON users.id=uid WHERE match=? ORDER BY seat',
      m.id,
    )
    return {
      matchId: m.id,
      roomId: m.room,
      gameId: m.game,
      version: m.version,
      game,
      window: m.window,
      me,
      players: rows.map(asActor),
      status: m.reason ?? 'active',
      canAct: controls && !m.ended,
      data: projections(
        db,
        compute,
        game,
        m,
        rows.map((a) => a.seat),
      )[1 + rows.findIndex((a) => a.seat === me.seat)],
      results: m.ended ? rows.map(({ seat, score }) => ({ seat, score })) : [],
    }
  }
  if (op === 'matches/abort') {
    ensure(room.host === user, 'HOST_ONLY', '仅房主可中止对局', 403)
    finish(db, m, 'aborted', now)
    notify.room(m.room)
    return { ok: true }
  }
  if (op === 'matches/claim') {
    ensure(!m.ended, 'ENDED', '对局已结束')
    const controller = p ? uid() : null
    if (p)
      db.run(
        'UPDATE participants SET controller=?,session=? WHERE match=? AND uid=?',
        controller,
        key,
        m.id,
        user,
      )
    notify.user(user)
    return { controller }
  }
  ensure(p, 'SPECTATOR', '观众没有此权限', 403)
  if (op === 'matches/receipt' || op === 'matches/act') {
    const prior = db.one(
      'SELECT * FROM receipts WHERE match=? AND uid=? AND command=?',
      m.id,
      user,
      b.commandId,
    )
    if (op === 'matches/receipt') {
      ensure(prior, 'NO_RECEIPT', '未找到此操作', 404)
      return JSON.parse(prior.ack)
    }
    ensure(controls, 'CONTROL_LOST', '此席位已由其他页面接管', 403)
    const fingerprint = hash(JSON.stringify([b.window, canonical(b.action)]))
    if (prior) {
      ensure(prior.fingerprint === fingerprint, 'ID_REUSED', '同一命令编号对应不同内容')
      return JSON.parse(prior.ack)
    }
    ensure(!m.ended, 'ENDED', '对局已结束')
    ensure(m.window === b.window, 'STALE_WINDOW', '局面已更新，请重新选择')
    const seats = db
      .all('SELECT seat FROM participants WHERE match=? ORDER BY seat', m.id)
      .map((row) => row.seat)
    const before = projections(db, compute, game, m, seats)
    const { state, views, out } = compute(game, {
      op: 'act',
      state: JSON.parse(m.state),
      seats,
      seat: p.seat,
      action: b.action,
    })
    const serialized = validateState(state)
    if (out.private) {
      for (const [index, seat] of [null, ...seats].entries()) {
        if (seat !== p.seat)
          ensure(
            JSON.stringify(canonical(before[index])) === JSON.stringify(canonical(views[index])),
            'PRIVATE_LEAK',
            '私密操作改变了他人视图',
            500,
          )
      }
    }
    const next = m.window + (out.private ? 0 : 1)
    const ack = { commandId: b.commandId, window: next, finished: !!out.scores }
    db.run(
      'UPDATE matches SET state=?,views=?,window=? WHERE id=?',
      serialized,
      JSON.stringify(views),
      next,
      m.id,
    )
    if (out.scores) {
      const list = db.all('SELECT uid FROM participants WHERE match=? ORDER BY seat', m.id)
      ensure(
        !out.private &&
          Array.isArray(out.scores) &&
          out.scores.length === list.length &&
          out.scores.every(Number.isSafeInteger),
        'BAD_RESULTS',
        '结算格式错误',
        500,
      )
      list.forEach((row, i) =>
        db.run('UPDATE participants SET score=? WHERE match=? AND uid=?', out.scores[i], m.id, row.uid),
      )
      finish(db, m, 'finished', now)
    }
    db.run(
      'INSERT INTO receipts VALUES(?,?,?,?,?)',
      m.id,
      user,
      b.commandId,
      fingerprint,
      JSON.stringify(ack),
    )
    if (out.private) notify.user(user)
    else notify.room(m.room)
    return ack
  }
  if (op === 'saves/list')
    return {
      slots: db.all(
        'SELECT slot,revision,updated FROM saves WHERE uid=? AND game=? ORDER BY updated DESC',
        user,
        m.game,
      ),
    }
  const saved = db.one(
    'SELECT revision,data,updated FROM saves WHERE uid=? AND game=? AND slot=?',
    user,
    m.game,
    b.slot,
  )
  if (op === 'saves/read')
    return {
      revision: saved?.revision ?? 0,
      data: saved ? JSON.parse(saved.data) : null,
      updated: saved?.updated ?? null,
    }
  ensure(controls && !m.ended, 'CONTROL_LOST', '仅对局当前控制者可存档', 403)
  ensure((saved?.revision ?? 0) === b.revision, 'SAVE_CHANGED', '存档已更改，请重新读取')
  if (op === 'saves/delete') {
    db.run('DELETE FROM saves WHERE uid=? AND game=? AND slot=?', user, m.game, b.slot)
    return { ok: true }
  }
  const json = JSON.stringify(b.data)
  ensure(json && Buffer.byteLength(json) <= 16384, 'SAVE_LIMIT', '存档最多 16 KiB', 413)
  if (!saved)
    ensure(
      db.one('SELECT count(*) n FROM saves WHERE uid=? AND game=?', user, m.game).n < 16,
      'SAVE_LIMIT',
      '每款游戏最多 16 个存档',
      413,
    )
  const { revision } = db.one(
    'INSERT INTO save_counters VALUES(?,?,1) ON CONFLICT(uid,game) DO UPDATE SET revision=revision+1 RETURNING revision',
    user,
    m.game,
  )
  db.run(
    'INSERT INTO saves VALUES(?,?,?,?,?,?) ON CONFLICT(uid,game,slot) DO UPDATE SET revision=excluded.revision,data=excluded.data,updated=excluded.updated',
    user,
    m.game,
    b.slot,
    revision,
    json,
    now,
  )
  return { revision, data: b.data, updated: now }
}
