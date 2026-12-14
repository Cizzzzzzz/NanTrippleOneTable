import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { readFileSync } from 'node:fs'
import { openStore, root } from '../server/db.js'
import { install } from '../server/catalog.js'
import { packet, loadPacket } from '../server/packages.js'
import { hash, ensure } from '../server/security.js'

// Optional, operator-owned distribution. Neither platform startup nor contracts scan games.
export function samples(db, dir = join(root, 'samples')) {
  const errors = []
  const index = JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8'))
  for (const { id, sha256, legacyHash } of index) {
    try {
      const bytes = loadPacket(join(dir, id + '.json'))
      ensure(hash(bytes) === sha256, 'BAD_DIGEST', '预置包校验失败')
      const data = packet.parse(JSON.parse(bytes))
      ensure(data.manifest.id === id, 'WRONG_PROJECT', '游戏标识不匹配')
      db.transaction(() => {
        ensure(
          !db.one('SELECT 1 FROM publisher_keys WHERE game=?', id) ||
            db.one('SELECT 1 FROM engines WHERE game=? AND version=?', id, data.manifest.version),
          'NOT_OWNER',
          '标识已保留',
        )
        install(db, data, { seed: true, legacyHash })
        // v1 web uploads were pinned to the old rule file. Only attach a byte-matched template.
        for (const r of db.all(
          "SELECT r.* FROM releases r LEFT JOIN engines e USING(game,version) WHERE e.game IS NULL AND json_extract(r.manifest,'$.driver')=?",
          data.manifest.driver,
        )) {
          if (r.digest !== hash(r.manifest + '|' + legacyHash)) continue
          db.run(
            'INSERT INTO engines(game,version,worker,contract) VALUES(?,?,?,?)',
            r.game,
            r.version,
            data.worker,
            JSON.stringify(data.contract),
          )
        }
      })
    } catch (e) {
      errors.push([id, e.message])
    }
  }
  return errors
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const db = openStore()
  try {
    const errors = samples(db)
    for (const [id, message] of errors) console.error(id, message)
    console.table(db.all('SELECT game,version,active FROM releases'))
    if (errors.length) process.exitCode = 1
  } finally {
    db.db.close()
  }
}
