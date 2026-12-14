import { join, dirname } from 'node:path'
import { backup } from 'node:sqlite'
import { existsSync, readFileSync } from 'node:fs'
import { openStore } from '../server/db.js'
import { publish } from '../server/catalog.js'
import { bind, installSigned, loadPacket } from '../server/packages.js'
import { advance, plan, transition, record } from '../server/operations.js'
import { verifyRelease } from '../server/preflight.js'
const [op, id, ver, arg1, arg2, arg3] = process.argv.slice(2)
const reviewed = process.argv.includes('--reviewed')
const emit = (x) => console.log(JSON.stringify(x, null, 2))
const db = openStore()
try {
  if (op === 'stage' || op === 'install') {
    const version = installSigned(
      db,
      id,
      loadPacket(ver),
      readFileSync(arg1, 'utf8').trim(),
      join(dirname(ver), 'resources'),
    )
    emit({ staged: version, ...plan(db, id) })
  } else if (op === 'verify') {
    emit(await verifyRelease(db, id, ver, { attest: reviewed }))
  } else if (op === 'plan' || op === 'status') {
    emit({
      ...plan(db, id),
      events: db.all('SELECT * FROM deployment_events WHERE game=? ORDER BY seq DESC LIMIT 12', id),
    })
  } else if (['maintain', 'promote', 'rollback', 'offline'].includes(op)) {
    const version = ver === '-' ? null : ver
    const revision = Number(arg1)
    const seconds = op === 'maintain' ? Number(arg2) : 0
    const notice = op === 'maintain' && !arg3?.startsWith('--') ? arg3 || '' : ''
    const request = process.argv.find((a) => a.startsWith('--request='))?.slice(10)
    const retry = request && db.one('SELECT 1 FROM deployment_events WHERE game=? AND request=?', id, request)
    if (!retry && version && op !== 'offline') await verifyRelease(db, id, version, { attest: reviewed })
    emit(transition(db, id, op, { version, revision, seconds, notice, request, reviewed }))
    if (op === 'maintain' && !seconds) advance(db, Date.now(), 32, id)
  } else if (op === 'backup') {
    if (!id || existsSync(id)) throw Error('请指定尚不存在的备份文件名')
    await backup(db.db, id)
    console.log('完成备份 ' + id)
  } else if (op === 'list') {
    console.table(db.all('SELECT game,version,active FROM releases'))
    console.table(
      db.all('SELECT id,author,manifest,length(bundle) AS size FROM applications WHERE status=?', 'pending'),
    )
  } else if (op === 'inspect') {
    const row = db.one('SELECT * FROM applications WHERE id=?', id)
    if (!row) throw Error('无此记录')
    console.log(JSON.stringify({ ...row, bundle: JSON.parse(row.bundle) }, null, 2))
  } else
    db.transaction(() => {
      if (op === 'bind') bind(db, id, readFileSync(ver))
      else if (op === 'pause' || op === 'resume') {
        const n = db.run(
          'UPDATE engines SET paused=? WHERE game=? AND version=?',
          Number(op === 'pause'),
          id,
          ver,
        ).changes
        if (!n) throw Error('无对应版本')
        db.run('UPDATE game_ops SET revision=revision+1 WHERE game=?', id)
        record(db, id, op, { version: ver })
      } else if (op === 'approve' || op === 'reject') {
        const row = db.one('SELECT * FROM applications WHERE id=? AND status=?', id, 'pending')
        if (!row) throw Error('无待审核记录')
        if (op === 'approve')
          publish(db, JSON.parse(row.manifest), { author: row.author, bundle: row.bundle })
        db.run(
          'UPDATE applications SET status=?,bundle=NULL WHERE id=?',
          op === 'approve' ? 'approved' : 'rejected',
          id,
        )
      } else if (op === 'publish') {
        const m = JSON.parse(readFileSync(id, 'utf8'))
        if (!m.entry) throw Error('独立登记需要 HTTPS 入口')
        publish(db, m)
      } else
        throw Error(
          '请参阅 docs/game-updates.md。旧 activate / disable 已关闭，请使用 plan / maintain / promote / rollback / offline。',
        )
      console.log('操作成功 ' + op + (['publish', 'approve'].includes(op) ? '，已暂存，尚未开放' : ''))
    })
} finally {
  db.db.close()
}
