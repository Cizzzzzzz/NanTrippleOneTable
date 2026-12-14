import {randomUUID} from 'node:crypto'
import driver from './rules.js'
import {run} from './runtime.js'

const names = ['小满','林屿','阿岚','远舟','南星','陈叔']
const failure = (code,message)=>({error:{code,message}})

// In-memory development host. Seats are chosen by the person at this computer.
// No platform identity or platform database is used.
export function createRoom(game, count=4){
  let seats, players, matchId, snapshot, revision, receipts
  function start(n){
    seats=Array.from({length:n},(_,i)=>i+1)
    players=seats.map((seat,i)=>({seat,name:names[i],avatar:i,id:'local-'+(101+i)}))
    matchId=randomUUID()
    revision=1
    receipts=new Map()
    snapshot=run(driver,{op:'setup',seats})
  }
  start(count)
  function view(seat){
    const index=seats.indexOf(seat)
    return {
      matchId,roomId:'local',gameId:game.id,game:{...game,minPlayers:driver.min,maxPlayers:driver.max},version:game.version,
      me:players[index]??{seat:null,id:'local-watch',name:'旁观者',avatar:0},players,
      status:snapshot.out.scores?'finished':'active',canAct:index>=0&&!snapshot.out.scores,window:revision,results:snapshot.out.scores?seats.map((s,i)=>({seat:s,score:snapshot.out.scores[i]})):[],data:snapshot.views[index+1]
    }
  }
  return function request({method,seat,match,body={}}){
    if(method==='view')return {view:view(seat)}
    if(match!==matchId)return failure('STALE_MATCH','本机已重新开桌，请刷新')
    if(method==='restart'){
      if(!Number.isInteger(body.count)||body.count<driver.min||body.count>driver.max||!seats.includes(seat))
        return failure('INVALID','请选择 2 至 6 个座位')
      start(body.count)
      return {view:view(1)}
    }
    if(!seats.includes(seat))return failure('CONTROL_LOST','旁观时无法操作')
    if(!['act','receipt'].includes(method)||!/^[-a-f0-9]{36}$/i.test(body.commandId))return failure('INVALID','指令无效')
    const key=seat+':'+body.commandId
    const old=receipts.get(key)
    if(method==='receipt')return old?{result:old.result}:failure('NO_RECEIPT','暂未收到回执')
    const hash=JSON.stringify([body.window,body.action])
    if(old) return old.hash===hash?{result:old.result,view:view(seat)}:failure('CONFLICT','指令号已被使用')
    if(snapshot.out.scores)return failure('FINISHED','本局已结束')
    if(body.window!==revision)return failure('STALE_WINDOW','桌面已更新，请重新确认')
    const next=run(driver,{op:'act',state:snapshot.state,seat,seats,action:body.action})
    if(next.error)return next
    snapshot=next
    const result={commandId:body.commandId,window:++revision,finished:!!next.out.scores}
    receipts.set(key,{result,hash})
    return {view:view(seat),result}
  }
}
