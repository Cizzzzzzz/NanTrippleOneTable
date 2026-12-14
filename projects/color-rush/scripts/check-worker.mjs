import {spawnSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {verifyPack} from '../sdk/resource-pack.mjs'
import {defaultSet} from '../cards.js'
const packet=JSON.parse(readFileSync('dist/release.json','utf8'))
verifyPack(packet.resources,'dist/resources')
const seats=[2,5,6,10]
let state
function run(op,seat,action){
  const child=spawnSync(process.execPath,['--input-type=module','--max-old-space-size=64','--permission','-'],{
    input:'globalThis.nanInput='+JSON.stringify({op,seats,seat,action,state})+';\n'+packet.worker,encoding:'utf8',timeout:3500
  })
  assert.equal(child.status,0,child.stderr)
  const result=JSON.parse(child.stdout)
  assert(!result.error,JSON.stringify(result.error))
  state=result.state
  assert.equal(result.views[0].hand.length,0)
  assert.equal(result.views.length,5)
  return result
}
run('setup')
const result=run('act',2,{type:'deal',set:defaultSet})
assert.deepEqual(run('project').views,result.views)
state.hands[2]=[{id:1000,color:'x',kind:'four'}]
const after=run('act',2,{type:'play',id:1000,color:'r'})
assert(after.views.every(v=>v.turn===5&&v.phase==='challenge'))
assert.deepEqual(run('project').views,after.views)
assert.deepEqual(run('act',5,{type:'challenge'}).out.scores,[27,0,0,0])
assert.equal(run('project').views[0].phase,'finished')
console.log('7 isolated invocations, resource hashes verified')
