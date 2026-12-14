import test from 'node:test'
import assert from 'node:assert/strict'
import {visibleFaces} from './dice.js'
import {roles,selectedRole,selectRole} from './characters.js'

function table(){
  const players=[{seat:2,id:'AA',name:'小港',avatar:0},{seat:8,id:'BB',name:'小港',avatar:0}]
  return {gameId:'property-tycoon',matchId:'test-X',window:4,canAct:true,status:'active',players,
    me:players[0],data:{serial:3,turn:8,phase:'purchase',dice:[3,2]}}
}
test('两枚骰子 36 种结果的朝向与权威点数一致，过程中无镜像或非法坐标',()=>{
  for(let a=1;a<=6;a++)for(let b=1;b<=6;b++){
    for(const [value,dir]of [[a,-1],[b,1]]){
      for(let k=0;k<=30;k++){
        const faces=visibleFaces(value,dir,k/30)
        assert.ok(faces.length>=1&&faces.length<=3)
        for(const f of faces){
          assert.ok([...f.n,...f.u,...f.v].every(Number.isFinite))
          assert.ok(Math.abs(f.u[0]*f.v[1]-f.u[1]*f.v[0]-f.n[2])<1e-10)
        }
        if(k===30)assert.equal(faces.at(-1).value,value)
      }
    }
  }
})
test('五种角色和恢复本人均不改变宿主身份、视图、动作窗口、轮次或骰子',()=>{
  const v=table(),initial=structuredClone(v)
  assert.equal(roles.length,6)
  for(const role of [...roles,roles[0]]){
    assert.ok(selectRole(v,role.id))
    assert.equal(selectedRole(v,v.me).id,role.id)
    assert.deepEqual(v,initial)
  }
})
test('同名同头像的玩家按 ID 分开记忆，变更对局默认本人，旁观及失控不可选择',()=>{
  const v=table()
  assert.ok(selectRole(v,'pilot'))
  const other={...v,me:v.players[1]}
  assert.equal(selectedRole(other,other.me).id,'self')
  assert.ok(selectRole(other,'courier'))
  assert.equal(selectedRole(v,v.me).id,'pilot')
  assert.equal(selectedRole({...v,matchId:'test-Y'},v.me).id,'self')
  for(const patch of [{me:{...v.me,seat:null}},{me:{...v.me,seat:8}},{canAct:false},{status:'finished'}])
    assert.equal(selectRole({...v,...patch},'captain'),false)
  assert.equal(selectRole(v,'custom-url'),false)
  assert.equal(selectedRole(v,v.me).id,'pilot')
})
