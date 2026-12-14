import {createServer} from 'node:http'
import {randomUUID} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {route,resourceView,sendResource} from './sdk/resource-pack.mjs'
import {run} from './runtime.js'
import {defaultSet} from './cards.js'
import driver from './rules.js'
import {decide} from './bot.js'
const pkg=JSON.parse(readFileSync('dist/release.json','utf8'))
const port=Number(process.env.PORT||JSON.parse(readFileSync('preview.json','utf8')).port)
const origin='http://127.0.0.1:'+port
const media=resourceView(pkg.manifest.id,pkg.resources)
const pages={...pkg.files,
 'index.html':media.html(pkg.files['index.html']),
 'game.css':media.expand(pkg.files['game.css']),
 'config.js':media.module+'export default '+JSON.stringify(origin),
 'lab.js':readFileSync('lab.js','utf8'),'lab.html':readFileSync('lab.html','utf8')}
const rooms=new Map()
const identities=['南风','小满','阿树','晴子','阿岚','依然','椰子','小夏','大吉','麦子']
function fail(code,message){throw Object.assign(new Error(message),{code})}
function create(n,solo,setup,bots){
  if(!Number.isInteger(n)||n<2||n>10) fail('INVALID','桌位数量不正确')
  const seats=Array.from({length:n},(_,i)=>i+1)
  const id=randomUUID(),key=randomUUID()
  const room={id,seats,bots,solo,owner:key,keys:new Map([[key,1]]),invites:new Map(),time:Date.now(),
    receipts:new Map(),listeners:new Set(),window:0,watch:randomUUID(),control:new Map(),
    players:seats.map((seat,i)=>({seat,avatar:[0,3,7,1,4,6,2,5,0,7][i],id:'LOCAL-'+id.slice(0,8)+'-'+(101+i),name:identities[i]+(bots&&i>0?'·机':'')})),
    step:run(driver,{op:'setup',seats})}
  room.keys.set(room.watch,null)
  if(!solo&&!bots) for(const s of seats.slice(1)) room.invites.set(randomUUID(),s)
  if(setup) commit(room,1,{window:0,commandId:randomUUID(),action:{type:'deal',set:defaultSet}})
  rooms.set(id,room)
  return {room:id,key}
}
function broadcast(r) {
  for(const stream of r.listeners) stream.write('data: '+r.window+'\n\n')
}
function commit(r,seat,b){
  if(!seat) fail('CONTROL_LOST','旁观席无法操作')
  if(typeof b.commandId!=='string'||b.commandId.length>80) fail('INVALID','错误的命令号')
  const key=seat+'/'+b.commandId
  if(r.receipts.has(key)) return r.receipts.get(key)
  if(b.window!==r.window) fail('STALE_WINDOW','牌桌有新动作，请重新确认')
  const step=run(driver,{op:'act',state:r.step.state,seats:r.seats,seat,action:b.action})
  if(step.error) fail(step.error.code,step.error.message)
  r.step=step
  const receipt={commandId:b.commandId,window:++r.window,finished:!!step.out.scores}
  r.receipts.set(key,receipt)
  broadcast(r)
  schedule(r)
  return receipt
}
// The preview host simulates other seats through the same validated command path.
function schedule(r){
  if(!r.bots||r.timer||!r.listeners.size)return
  const {phase,turn,loose}=r.step.views[0]
  if(['setup','round','finished'].includes(phase)||turn===1&&loose!==1)return
  const window=r.window
  r.timer=setTimeout(()=>{
    r.timer=null
    if(!r.listeners.size)return
    if(window!==r.window)return schedule(r)
    const seat=turn===1?2:turn
    const action=decide(r.step.views[r.seats.indexOf(seat)+1],seat)
    commit(r,seat,{action,window,commandId:randomUUID()})
  },loose===1?2600:1050)
}
function project(r,seat,canAct){
  const scores=r.step.out.scores
  return {roomId:r.id,matchId:r.id,gameId:pkg.manifest.id,version:pkg.manifest.version,
    game:{...pkg.manifest,minPlayers:driver.min,maxPlayers:driver.max},window:r.window,
    players:r.players,me:r.players.find(p=>p.seat===seat)??{seat:null,id:'WATCH',name:'旁观者',avatar:0},
    status:scores?'finished':'active',canAct:!scores && !!seat && canAct,
    data:r.step.views[r.seats.indexOf(seat)+1],
    results:scores?r.seats.map((seat,i)=>({seat,score:scores[i]})):[]}
}
function handle(b){
  if(b.method==='new') return create(b.n,b.solo===true,b.quick===true,b.bots===true&&!b.solo)
  const r=rooms.get(b.room)
  if(!r) fail('GONE','这张本地桌已关闭')
  if(b.method==='join'){
    const seat=r.invites.get(b.ticket)
    if(!seat) fail('USED','邀请已使用或无效，请打开原标签页')
    const key=randomUUID()
    r.invites.delete(b.ticket)
    r.keys.set(key,seat)
    if(typeof b.name==='string'&&b.name.trim())r.players[seat-1].name=b.name.trim().slice(0,12)
    broadcast(r)
    return {room:r.id,key}
  }
  if(!r.keys.has(b.key))fail('GONE','没有这张桌的本机凭据')
  r.time=Date.now()
  const seat=r.keys.get(b.key),owner=r.owner===b.key
  if(b.method==='claim'){
    if(seat!==null && r.control.get(b.key)!==b.tab){
      r.control.set(b.key,b.tab)
      broadcast(r)
    }
    return {seat,owner,solo:r.solo}
  }
  const can=r.control.get(b.key)===b.tab
  if(b.method==='view')return project(r,seat,can)
  if(b.method==='info')return {seat,owner,solo:r.solo,bots:r.bots,players:r.players,
    invites:owner?[...r.invites.entries()]:[],watch:r.watch}
  if(b.method==='receipt'){
    const receipt=r.receipts.get(seat+'/'+b.commandId)
    if(!receipt)fail('NO_RECEIPT','未找到回执')
    return receipt
  }
  if(!can)fail('CONTROL_LOST','本页没有控制权')
  if(b.method==='switch' && owner && r.solo && r.seats.includes(b.seat)){
    r.keys.set(b.key,b.seat)
    broadcast(r)
    return {}
  }
  if(b.method==='act') return commit(r,seat,b)
  fail('INVALID','当前本机牌桌不支持该操作')
}
const server=createServer(async(req,res)=>{
  if(req.headers.host!=='127.0.0.1:'+port) return res.writeHead(403).end()
  const url=new URL(req.url,origin)
  res.setHeader('Cache-Control','no-store')
  if(url.pathname==='/events'){
    const r=rooms.get(url.searchParams.get('room'))
    if(!r)return res.writeHead(404).end()
    res.writeHead(200,{'Content-Type':'text/event-stream','X-Accel-Buffering':'no'})
    r.listeners.add(res)
    schedule(r)
    res.write('data: '+r.window+'\n\n')
    req.on('close',()=>r.listeners.delete(res))
    return
  }
  if(req.url==='/step' && req.method==='POST' && req.headers.origin===origin) {
    res.setHeader('Content-Type','application/json;charset=utf-8')
    try {
      let raw=''
      req.setEncoding('utf8')
      for await(const chunk of req){raw+=chunk;if(raw.length>16384)fail('INVALID','请求过大')}
      res.end(JSON.stringify(handle(JSON.parse(raw))))
    }catch(err){
      res.end(JSON.stringify({error:{code:err.code??'INVALID',message:err.code?err.message:'无效的请求'}}))
    }
    return
  }
  const resource=route.exec(req.url)
  if(resource&&resource[1]===pkg.manifest.id) return sendResource(req,res,'dist/resources',resource[2],media.keys.get(resource[2]))
  if(url.pathname==='/favicon.ico')return res.writeHead(204).end()
  const file=url.pathname==='/'?'lab.html':url.pathname.slice(1)
  if(!Object.hasOwn(pages,file)) return res.writeHead(404).end()
  if(file==='index.html')res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; font-src 'self'; frame-ancestors 'self'; base-uri 'none'")
  res.writeHead(200,{'Content-Type':{js:'text/javascript',html:'text/html',css:'text/css'}[file.split('.').pop()]+';charset=utf-8'})
  res.end(pages[file])
})
setInterval(()=>{for(const [id,r] of rooms){
  if(!r.listeners.size&&Date.now()-r.time>12*3600000)rooms.delete(id)
  for(const stream of r.listeners)stream.write(': live\n\n')
}},20000).unref()
server.listen(port,'127.0.0.1',()=>console.log('四色牌桌 · 本机试玩',origin))
