import { join, dirname } from 'node:path'
import { backup } from 'node:sqlite'
import { existsSync, readFileSync } from 'node:fs'
import { openStore } from '../server/db.js'
import { publish } from '../server/catalog.js'
import { bind, installSigned, loadPacket } from '../server/packages.js'
const [op, id, ver] = process.argv.slice(2)
const db = openStore()
try {
  if (op === 'backup') {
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
      else if (op === 'install')
        installSigned(
          db,
          id,
          loadPacket(ver),
          readFileSync(process.argv[5], 'utf8').trim(),
          join(dirname(ver), 'resources'),
        )
      else if (op === 'pause' || op === 'resume') {
        const n = db.run(
          'UPDATE engines SET paused=? WHERE game=? AND version=?',
          Number(op === 'pause'),
          id,
          ver,
        ).changes
        if (!n) throw Error('无对应版本')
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
      } else if (op === 'activate' || op === 'disable') {
        if (!db.one('SELECT 1 FROM releases WHERE game=? AND version=?', id, ver)) throw Error('无此版本')
        if (op === 'activate') db.run('UPDATE releases SET active=0 WHERE game=?', id)
        db.run('UPDATE releases SET active=? WHERE game=? AND version=?', Number(op === 'activate'), id, ver)
      } else
        throw Error(
          'bind <game> <public.pem> | install <game> <release.json> <release.sig> | pause/resume <game> <version> | list | approve <id> | reject <id> | publish <json> | activate/disable <game> <version> | backup <path>',
        )
      console.log('操作成功 ' + op)
    })
} finally {
  db.db.close()
}
