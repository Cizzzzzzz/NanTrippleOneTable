import test from 'node:test'
import assert from 'node:assert/strict'
import driver from './rules.js'
import { run } from './runtime.js'
test('空席、旁观与结算', () => {
  const seats = [1, 3]
  let step = run(driver, { op: 'setup', seats })
  for (let n = 1; n <= 3; n++) {
    step = run(driver, { op: 'act', state: step.state, seats, seat: 3, action: { type: 'point' } })
    assert.equal(step.views[0].points[1], n)
  }
  assert.deepEqual(step.out.scores, [0, 3])
})
