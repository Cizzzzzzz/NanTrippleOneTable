import { verify } from 'node:crypto'
import { ensure } from './security.js'

export function publisherRequest(db, origin, { gameId, action, issuedAt, signature }, now = Date.now()) {
  const key = db.one('SELECT public_key FROM publisher_keys WHERE game=?', gameId)
  const message = JSON.stringify(['nan-sync-v1', origin, gameId, action, issuedAt])
  ensure(
    key &&
      Math.abs(now - issuedAt) <= 120000 &&
      verify(null, Buffer.from(message), key.public_key, Buffer.from(signature, 'base64')),
    'BAD_SIGNATURE',
    '请检查游戏签名、目标大厅及系统时间',
    403,
  )
  return db.transaction(() => {
    if (action === 'check') {
      const prior = db.one('SELECT * FROM delivery_requests WHERE game=?', gameId)
      ensure(!prior || issuedAt > prior.issued, 'REPLAY', '已处理此请求')
      ensure(!prior || now - prior.requested >= 60000, 'RATE_LIMIT', '每个游戏每分钟最多请求一次', 429)
      db.run('INSERT OR REPLACE INTO delivery_requests VALUES(?,?,?,1)', gameId, issuedAt, now)
    }
    const job = db.one('SELECT target,state,updated,detail FROM delivery_jobs WHERE game=?', gameId)
    const pending = !!db.one('SELECT 1 FROM delivery_requests WHERE game=? AND pending=1', gameId)
    return {
      gameId,
      pending,
      state: job?.state ?? 'unknown',
      target: job?.target ?? null,
      updated: job?.updated ?? null,
      detail: job?.detail ?? '',
    }
  })
}
