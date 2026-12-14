import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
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
const b=act(a,1,{type:'rules',settings:{...a.state.settings,rounds:2}})
const c=act(b,1,{type:'draw',pack:2})
const secret=c.views[1].hand[0].id
for(const i of [0,2])assert.ok(!JSON.stringify(c.views[i]).includes(secret))
assert.deepEqual(worker({op:'project',state:c.state}).views,c.views)
assert.equal(act(c,1,{type:'pass'}).error.code,'TURN')
assert.equal(act(c,3,{type:'pass',extra:1}).error.code,'INVALID')
const card=c.views[2].rows[0].at(-1)
const d=act(c,3,{type:'collect',take:[...card.price,0],give:[0,0,0,0,0,0]})
const e=act(d,1,{type:'pass'})
const f=act(e,3,{type:'purchase',id:card.id,gold:[0,0,0,0,0]})
assert.deepEqual(f.out.scores,[0,card.points])
assert.equal(f.state.turn,null)
assert.equal(act(f,3,{type:'pass'}).error.code,'FINISHED')
assert.deepEqual(worker({op:'project',state:f.state}).views,f.views)
console.log(pkg.manifest.id,pkg.manifest.version,calls,'worker invocations passed. Scores',f.out.scores)

