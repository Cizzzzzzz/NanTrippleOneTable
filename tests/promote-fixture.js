import { verifyRelease } from '../server/preflight.js'
import { plan, transition } from '../server/operations.js'
export const stubRule =
  'console.log(JSON.stringify({state:{},views:[null,...globalThis.nanInput.seats].map(()=>({})),out:{}}))'
export async function promote(db, id, version, action = 'promote') {
  await verifyRelease(db, id, version, { attest: true, gameOrigin: 'http://localhost:4311' })
  const op = plan(db, id)
  if (op.mode === 'online') transition(db, id, 'maintain', { version, revision: op.revision })
  transition(db, id, action, { version, revision: plan(db, id).revision })
}
