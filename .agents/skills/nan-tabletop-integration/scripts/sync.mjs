// Standalone publisher client. Never send a private key, artifact URL or deployment command.
import { sign, createPrivateKey } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [action, id, keyPath, source] = process.argv.slice(2)
if (
  !['check', 'status', 'sign'].includes(action) ||
  !/^[a-z][a-z0-9-]{1,39}$/.test(id) ||
  !keyPath ||
  !source
)
  throw Error('sync.mjs <check|status|sign> <gameId> <private.pem> <HTTPS origin|candidate directory>')
const key = createPrivateKey(readFileSync(keyPath))
if (key.asymmetricKeyType !== 'ed25519') throw Error('Ed25519 required')
const signature = (bytes) => sign(null, bytes, key).toString('base64')
if (action === 'sign') {
  const bytes = readFileSync(join(source, 'release.json'))
  if (JSON.parse(bytes).manifest?.id !== id) throw Error('Wrong project')
  writeFileSync(join(source, 'release.sig'), signature(bytes), { flag: 'wx' })
} else {
  const origin = new URL(source).origin
  if (origin !== source || !origin.startsWith('https://')) throw Error('Canonical HTTPS origin required')
  const issuedAt = Date.now()
  const response = await fetch(origin + '/api/v1/games/sync', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: { 'content-type': 'application/json', origin },
    body: JSON.stringify({
      gameId: id,
      action,
      issuedAt,
      signature: signature(Buffer.from(JSON.stringify(['nan-sync-v1', origin, id, action, issuedAt]))),
    }),
  })
  console.log(await response.json())
  if (!response.ok) process.exitCode = 1
}
