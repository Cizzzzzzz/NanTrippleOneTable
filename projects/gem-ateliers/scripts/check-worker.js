import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {choose} from '../host.js'
const pkg=JSON.parse(readFileSync('dist/release.json','utf8'))
assert.deepEqual(pkg.contract,JSON.parse(readFileSync('dist/contract.json','utf8')))
const seats=[1,3]
let calls=0
function worker(input){
  const res=spawnSync(process.execPath,['--permission','--max-old-space-size=64','--input-type=module'],{
    encoding:'utf8',input:'globalThis.nanInput='+JSON.stringify({seats,...input})+';\n'+pkg.worker,
    timeout:6000,env:{},maxBuffer:2*1024*1024,windowsHide:true
  })
  assert.ifError(res.error)
  assert.equal(res.status,0,res.stderr?.slice(-900))
  const out=JSON.parse(res.stdout)
  if(!out.error){
    assert.ok(Buffer.byteLength(JSON.stringify(out.state))<=524288)
    assert.equal(out.views.length,seats.length+1)
  }
  calls++
  return out
}
const act=(r,seat,action)=>worker({op:'act',seat,action,state:r.state})
const a=worker({op:'setup'})
assert.equal(a.state.turn,1)
const c=act(a,1,{type:'draw',pack:2})
const secret=c.views[1].hand[0].id
for(const i of [0,2])assert.ok(!JSON.stringify(c.views[i]).includes(secret))
assert.equal(c.views[1].bank[5],4)
assert.deepEqual(worker({op:'project',state:c.state}).views,c.views)
assert.equal(act(c,1,{type:'draw',pack:0}).error.code,'TURN')
assert.equal(act(c,3,{type:'collect',take:[0,0,0,0,0,1],give:[0,0,0,0,0,0]}).error.code,'TOKENS')
assert.equal(act(c,3,{type:'rules'}).error.code,'INVALID')
let r=c
for(let i=0;i<150&&!r.out.scores;i++){
  const seat=r.state.turn
  r=act(r,seat,choose(r.views[seats.indexOf(seat)+1],seat))
  assert.ok(!r.error)
}
assert.ok(Math.max(...r.out.scores)>=15)
assert.equal(r.state.steps%seats.length,0)
assert.deepEqual(worker({op:'project',state:r.state}).views,r.views)
assert.deepEqual(pkg.contract,JSON.parse(readFileSync('dist/contract.json')))
console.log(pkg.manifest.id,pkg.manifest.version,calls,'worker invocations passed. Scores',r.out.scores)
