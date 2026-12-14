// Rehearse upgrades on an isolated copy only. Only exercise previously exposed versions. Skip unapproved candidates.
import { openStore } from '../server/db.js'
import { verifyRelease } from '../server/preflight.js'
import { catalogStatus } from '../server/operations.js'
import { api } from '../server/schema.js'
import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
const [file] = process.argv.slice(2)
if (!file || !existsSync(file) || process.argv[3] !== '--test-copy')
  throw Error('check-releases.js <isolated-copy.sqlite> --test-copy')
const db = openStore(file)
try {
  const active = api['games/status'].output.parse(catalogStatus(db)).games
  const all = db.all(
    'SELECT game,version,active,paused FROM releases JOIN engines USING(game,version) JOIN release_checks USING(game,version) WHERE exposed IS NOT NULL ORDER BY game,version',
  )
  for (const { game, version, active, paused } of all) {
    if (paused) {
      console.log('paused', game, version)
      continue
    }
    const data = await verifyRelease(db, game, version, { gameOrigin: 'http://localhost', attest: true })
    console.log(active ? 'current' : 'history', game, version, data.bundleId ?? 'external')
  }
  assert.equal(
    db.one(
      'SELECT count(*) n FROM releases LEFT JOIN engines USING(game,version) LEFT JOIN release_checks USING(game,version) WHERE engines.game IS NULL OR release_checks.game IS NULL',
    ).n,
    0,
  )
  assert.deepEqual(db.all('PRAGMA foreign_key_check'), [])
  assert.equal(db.one('PRAGMA integrity_check').integrity_check, 'ok')
  console.log('catalog', active.length, 'published', all.length, 'integrity ok')
} finally {
  db.db.close()
}
