import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'

export const uid = randomUUID
export const secret = () => randomBytes(32).toString('base64url')
export const hash = (value) => createHash('sha256').update(value).digest('hex')
export const subject = (game, user) => hash(game + '|' + user).slice(0, 32)
export class Problem extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}
export function ensure(ok, code, message, status = 409) {
  if (!ok) throw new Problem(status, code, message)
}
const derive = promisify(scrypt)
let busy = 0
export async function passwordDigest(password, saved) {
  ensure(busy < 3, 'BUSY', '请稍后重试', 429)
  const [, salt, expected] = saved?.split('$') ?? ['', secret()]
  busy++
  try {
    const digest = await derive(password, salt, 64, { N: 131072, r: 8, p: 1, maxmem: 160 * 1024 * 1024 })
    if (saved) return timingSafeEqual(Buffer.from(expected, 'hex'), digest)
    return ['scrypt1', salt, digest.toString('hex')].join('$')
  } finally {
    busy--
  }
}
export const duration = 7 * 86400
export function sessionKey(header = '') {
  return hash(header.match(/(?:^|;\s*)nan_session=([A-Za-z0-9_-]{43})(?:;|$)/)?.[1] ?? '')
}
export function principal(store, key) {
  return store.one('SELECT uid,expires FROM sessions WHERE digest=? AND expires>?', key, Date.now())?.uid
}
export async function signIn(store, kind, { login, password, name }) {
  const prior = store.one('SELECT id,password FROM users WHERE login=?', login)
  const proof = await passwordDigest(password, kind === 'login' ? prior?.password : undefined)
  const id = kind === 'login' ? prior?.id : uid()
  if (kind === 'login') ensure(prior && proof === true, 'BAD_LOGIN', '账号或密码不正确', 401)
  const token = secret()
  store.transaction(() => {
    if (kind === 'register') {
      const change = store.run(
        'INSERT OR IGNORE INTO users VALUES(?,?,?,?,?,?)',
        id,
        login.toLowerCase(),
        proof,
        name,
        0,
        Date.now(),
      )
      ensure(change.changes, 'TAKEN', '账号已被使用')
    }
    store.run('INSERT INTO sessions VALUES(?,?,?)', hash(token), id, Date.now() + duration * 1000)
  })
  return token
}
