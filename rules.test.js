import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {run} from './runtime.js'
import game from './rules.js'
import {config,comparePlayers,availablePicks,invoice,identity,permits,blank,total} from './model.js'
import {choose,localTable} from './host.js'
import {session} from './ui.js'
import {scenes,portraits} from './collection.js'
const read=file=>JSON.parse(readFileSync(file,'utf8'))
const manifest=read('game.json')
const fresh=(seats=[1,3])=>run(game,{op:'setup',seats})
const seats=s=>s.players.map(p=>p.seat)
function attempt(state,action,seat=state.turn){
  return run(game,{op:'act',state,action,seat,seats:seats(state)})
}
function move(state,action,seat=state.turn){
  const result=attempt(state,action,seat)
  assert.equal(result.error,undefined,JSON.stringify(result.error))
  return result.state
}
function reject(state,action,code,seat=state.turn){
  const before=JSON.stringify(state)
  assert.equal(attempt(state,action,seat).error?.code,code)
  assert.equal(JSON.stringify(state),before)
}
const pass={type:'pass'}
const collect=(take,give=blank())=>({type:'collect',take,give})
const buy=(card,gold=[0,0,0,0,0])=>({type:'purchase',id:card.id,gold})
const rules=options=>({type:'rules',settings:{...config,...options}})
const draw={type:'draw',pack:0}
function invariant(view){
  const {players,bank,left,rows,settings}=view
  const live=rows.flat().filter(Boolean)
  assert.equal(live.length+total(left)+total(players.map(x=>x.held+x.stock.length)),60)
  assert.equal(view.portraits.length+total(players.map(x=>x.portraits.length)),3)
  for(let j=0;j<6;j++){
    assert.ok(bank[j]>=0)
    assert.equal(bank[j]+total(players.map(p=>p.wallet[j])),j===5?5:[4,5,7][players.length-2])
  }
  for(const p of players){
    assert.ok(total(p.wallet)<=settings.capacity&&p.wallet.every(n=>n>=0))
    assert.ok(p.held<=settings.storage)
    assert.equal(p.score,total([...p.stock,...p.portraits].map(c=>c.points)))
    assert.equal(total(p.discount),p.stock.length)
  }
}
test('独立 60 张发展牌，开局每区五幅不同画面，席位可以不连续',()=>{
  for(const group of [[1,3],[2,3,8],[2,4,9,12]]){
    const {state:s,views}=fresh(group)
    invariant(views[0])
    assert.equal(views.length,group.length+1)
    assert.equal(s.turn,group[0])
    assert.equal(new Set([...s.rows,...s.decks].flat().map(c=>c.id)).size,60)
    for(const row of s.rows)assert.equal(new Set(row.map(c=>c.art)).size,5)
    assert.equal(move(s,draw).turn,group[1])
  }
  for(const bad of [[1],[1,1],[0,1],[1,13],[2,1],[1,2,3,4,5]])assert.throws(()=>fresh(bad),{code:'SEATS'})
})
const triple=collect([1,1,1,0,0,0])
test('动作只接受当前席位、真实存在的牌和合法结构',()=>{
  const s=fresh().state
  reject(s,draw,'FORBIDDEN',null)
  reject(s,draw,'FORBIDDEN',2)
  reject(s,draw,'TURN',3)
  for(const a of [{...draw,seat:1},{...draw,pack:3},{type:'win'},collect([1,1]),collect([-1,0,0,0,0,0]),rules({rounds:12}),{...buy(s.rows[0][0]),gold:[.1,0,0,0,0]},pass,{type:'finish'},{type:'vote',yes:true}])reject(s,a,'INVALID')
})
test('初始筹码、三色或同色两枚、稀缺库存和禁取黄金',()=>{
  for(const seats of [[1,3],[1,2,3],[1,2,3,4]]){
    const {state:s,views}=fresh(seats)
    invariant(views[0])
    const two=collect([2,0,0,0,0,0])
    assert.equal(move(s,two).players[0].wallet[0],2)
    assert.equal(total(move(s,triple).players[0].wallet),3)
    assert.equal(availablePicks(s.bank).length,15)
    for(const bad of [[1,1,0,0,0,0],[1,0,0,0,0,0],[0,0,0,0,0,1],[2,1,0,0,0,0],[3,0,0,0,0,0]])reject(s,collect(bad),'TOKENS')
    s.bank=[3,0,0,1,0,4]
    reject(s,two,'TOKENS')
    assert.deepEqual(move(s,collect([1,0,0,1,0,0])).players[0].wallet,[1,0,0,1,0,0])
  }
})
test('只能退超出的筹码，允许退刚拿到的同色筹码',()=>{
  const s=fresh().state
  reject(s,collect(triple.take,[1,0,0,0,0,0]),'TOKENS')
  s.players[0].wallet=[1,2,2,2,2,0]
  reject(s,triple,'TOKENS')
  reject(s,collect(triple.take,[0,0,0,0,0,2]),'TOKENS')
  const t=move(s,collect(triple.take,[2,0,0,0,0,0]))
  assert.deepEqual(t.players[0].wallet,[0,3,3,2,2,0])
})
test('满仓时明牌预留和暗抽允许退彩色筹码或刚获得的黄金，取消不推进局面',()=>{
  const s=fresh().state
  s.players[0].wallet=[2,2,2,2,2,0]
  s.bank=[2,2,2,2,2,5]
  for(const a of [draw,{type:'reserve',id:s.rows[1][1].id}]){
    reject(s,a,'TOKENS')
    const t=move(s,{...a,give:[0,0,1,0,0,0]})
    assert.equal(t.players[0].wallet[5],1)
    assert.equal(t.bank[5],4)
    const u=move(s,{...a,give:[0,0,0,0,0,1]})
    assert.equal(u.players[0].hand.length,1)
    assert.deepEqual(u.bank,s.bank)
    assert.deepEqual(u.players[0].wallet,s.players[0].wallet)
    assert.equal(u.turn,3)
  }
})
test('无黄金可预留但不能额外退筹',()=>{
  const s=fresh().state
  s.bank[5]=0
  assert.equal(move(s,draw).players[0].wallet[5],0)
  reject(s,{...draw,give:[0,0,0,0,0,1]},'TOKENS')
})
test('暗抽私密，旧局 JSON 恢复保持抽牌顺序与各席位手牌',()=>{
  const s=fresh().state,secret=s.decks[0].at(-1)
  const a=attempt(s,draw)
  assert.equal(a.views[1].hand[0].id,secret.id)
  assert.equal(a.views[1].left[0],14)
  for(const i of [0,2]){
    const v=a.views[i]
    assert.ok(!JSON.stringify(v).includes(secret.id))
    assert.equal(v.players[0].held,1)
    assert.ok(!('decks' in v)&&v.players.every(p=>!('hand'in p)))
    assert.deepEqual(v.hand,[])
    assert.equal(v.events[0].name,'')
    assert.equal(v.events[0].source,'deck-0')
  }
  reject(a.state,buy(secret),'MISSING')
  assert.deepEqual(run(game,{op:'project',state:JSON.parse(JSON.stringify(a.state)),seats:[1,3]}).views,a.views)
  a.views[1].players[0].wallet[5]=10
  assert.equal(a.views[0].players[0].wallet[5],1)
  assert.equal(a.state.players[0].wallet[5],1)
})
test('空堆拒绝暗抽，明牌无牌可补时留空，第四次预留失败',()=>{
  const s=fresh().state
  s.decks[0]=[]
  reject(s,draw,'EMPTY')
  const t=move(s,{type:'reserve',id:s.rows[0][0].id})
  assert.equal(t.rows[0][0],null)
  t.players[1].hand=t.decks[1].splice(0,3)
  reject(t,{type:'draw',pack:1},'FULL')
})
test('明牌预留补位，购买本人手牌可用黄金，不能重复购买',()=>{
  let s=fresh().state
  const c=s.rows[0][0],replacement=s.decks[0].at(-1)
  s=move(s,{type:'reserve',id:c.id})
  assert.deepEqual(s.rows[0][0],replacement)
  reject(s,buy(c),'MISSING')
  s=move(s,draw)
  const p=s.players[0]
  p.wallet=[...c.price,1]
  const k=c.price.findIndex(Boolean)
  p.wallet[k]--
  reject(s,buy(c),'PAY')
  const t=move(s,buy(c,invoice(p,c).use))
  assert.deepEqual(t.rows,s.rows)
  assert.equal(t.players[0].hand.length,0)
  assert.equal(t.players[0].discount[c.color],1)
  assert.equal(t.players[0].score,c.points)
  assert.equal(total(t.players[0].wallet),0)
  reject(move(t,draw),buy(c),'MISSING')
})
test('自选黄金替代在手彩色筹码，扣费和补牌只执行一次',()=>{
  const s=fresh().state,c=s.rows[1][1]
  const k=c.price.findIndex(Boolean),gold=[0,0,0,0,0]
  gold[k]=1
  s.players[0].wallet=[...c.price,1]
  const t=move(s,buy(c,gold))
  assert.equal(t.players[0].wallet[k],1)
  assert.equal(t.players[0].wallet[5],0)
  assert.equal(t.decks[1].length,14)
})
test('人物来访自动完成，最后一轮结束前其他玩家还有行动机会',()=>{
  const s=fresh([2,4]).state
  const p=s.players[0]
  p.score=13
  p.discount=[4,4,4,4,4]
  s.portraits.splice(1)
  const t=move(s,draw)
  assert.equal(t.lastRound,true)
  assert.equal(t.turn,4)
  assert.equal(t.players[0].portraits.length,1)
  const result=attempt(t,draw)
  assert.deepEqual(result.out.scores,[15,0])
  assert.equal(result.state.turn,null)
  reject(result.state,draw,'FINISHED',2)
})
test('同时满足多位时只能选一位，断线重投影保留选择，末席选完立即结算',()=>{
  const s=move(fresh().state,draw)
  s.players[1].score=14
  s.players[1].discount=[6,6,6,6,6]
  const t=move(s,triple)
  assert.equal(t.turn,3)
  assert.equal(t.choice.length,3)
  assert.equal(t.steps,1)
  reject(t,draw,'CHOICE')
  reject(t,{type:'claim',art:0},'REQUIREMENTS')
  const rebuilt=run(game,{op:'project',state:t,seats:[1,3]}).views[2]
  assert.deepEqual(rebuilt.choice,t.choice)
  const result=attempt(t,{type:'claim',art:t.choice[2]})
  assert.deepEqual(result.out.scores,[0,16])
  assert.equal(result.state.portraits.length,2)
  assert.equal(result.state.steps,2)
})
test('同分时少牌优先，发展牌数相同并列',()=>{
  const p={score:15,stock:[1]},q={score:15,stock:[2,3]}
  assert.ok(comparePlayers(p,q)<0)
  assert.equal(comparePlayers(p,{...p}),0)
})
test('按席位与局内 ID 对齐 SDK，0 号头像和重名保留',()=>{
  const t=localTable(manifest,2,false)
  const v=t.request(1,'tab','claim')
  assert.equal(v.me.avatar,0)
  v.players=[...v.players].reverse().map(p=>({...p,name:'同名'}))
  assert.equal(identity(v,1).id,v.me.id)
  assert.equal(identity(v,1).avatar,0)
  assert.equal(identity(v,3).id,v.players[0].id)
  assert.ok(permits(v))
  assert.ok(!permits({...v,me:{...v.me,id:'other'}}))
  assert.ok(!permits(t.request(null,'watch','view')))
})
test('同一命令只执行一次，回执按席隔离，旧窗口失控，过期版本拒绝',()=>{
  const t=localTable(manifest,2,false)
  const commandId=crypto.randomUUID()
  const v=t.request(1,'a','claim')
  const body={commandId,window:v.window,action:draw}
  const receipt=t.request(1,'a','act',body)
  assert.equal(receipt.window,v.window+1)
  assert.deepEqual(t.request(1,'a','act',body),receipt)
  assert.deepEqual(t.request(1,'a','receipt',{commandId}),receipt)
  assert.equal(t.request(3,'b','receipt',{commandId}).error.code,'NO_RECEIPT')
  assert.equal(t.request(3,'b','claim').data.hand.length,0)
  assert.equal(t.request(3,'b','act',body).error.code,'STALE_WINDOW')
  assert.equal(t.request(1,'c','claim').data.hand.length,1)
  assert.equal(t.request(1,'a','view').canAct,false)
  assert.equal(t.request(1,'a','act',body).error.code,'CONTROL_LOST')
  assert.equal(t.request(null,'watch','act',body).error.code,'CONTROL_LOST')
  assert.equal(t.request(2,'b','claim').error.code,'DENIED')
})
const fail=code=>{throw Object.assign(Error(code),{code})}
test('丢包时先查回执，幂等重试复用命令号，过时推送无效',async()=>{
  const table=localTable(manifest,2,false)
  const view=()=>table.request(1,'a','view')
  const calls=[]
  const sdk={
    refresh:async()=>view(),
    receipt:async id=>{calls.push(['receipt',id]);fail('NO_RECEIPT')},
    act:async(action,window,commandId)=>{
      calls.push(['act',commandId])
      if(calls.length===1)fail('NETWORK')
      return table.request(1,'a','act',{action,window,commandId})
    }
  }
  const s=session(sdk,()=>{},()=>{})
  const v=table.request(1,'a','claim')
  s.accept(v)
  await s.act(draw)
  assert.equal(s.status().waiting,true)
  await s.act(pass)
  assert.equal(calls.length,2)
  await s.act(null,true)
  assert.equal(s.status().waiting,false)
  assert.deepEqual(calls.map(x=>x[0]),['act','receipt','receipt','act'])
  assert.equal(new Set(calls.map(x=>x[1])).size,1)
  assert.equal(s.status().v.data.hand.length,1)
  s.accept(v)
  assert.equal(s.status().mine,false)
  assert.equal(s.status().v.window,2)
  s.change(false)
  assert.equal(s.status().control,false)
})
test('已提交但回包超时，回执确认后不再发起动作，刷新恢复状态',async()=>{
  const t=localTable(manifest,2,false)
  let count=0
  const sdk={
    refresh:async()=>t.request(1,'a','view'),
    receipt:async commandId=>t.request(1,'a','receipt',{commandId}),
    act:async(action,window,commandId)=>{
      count++
      t.request(1,'a','act',{action,window,commandId})
      fail('TIMEOUT')
    }
  }
  const s=session(sdk,()=>{},()=>{})
  s.accept(t.request(1,'a','claim'))
  await Promise.all([s.act(draw),s.act(draw)])
  assert.equal(count,1)
  assert.equal(s.status().waiting,false)
  assert.equal(s.status().v.data.hand.length,1)
  assert.equal(s.status().v.data.steps,1)
})
test('切换对局后丢弃旧局异步刷新，旁观不能发出指令',async()=>{
  let done
  const a=localTable(manifest,2,false),b=localTable(manifest,3,false)
  const s=session({refresh:()=>new Promise(resolve=>{done=resolve}),act:()=>assert.fail()},()=>{},()=>{})
  s.accept(a.request(1,'a','claim'))
  const task=s.refresh()
  s.accept(b.request(null,'b','view'))
  done(a.request(1,'a','view'))
  await task
  await s.act(pass)
  assert.equal(s.status().v.matchId,b.id)
  assert.equal(s.status().control,false)
})
for(const n of [2,3,4])test(n+' 人独立完整对局，逐步核对隐藏手牌、积分与资源守恒',()=>{
  const seats=[1,3,5,7].slice(0,n)
  let r=fresh(seats)
  for(let k=0;k<180&&!r.out.scores;k++){
    const turn=r.state.turn,actor=seats.indexOf(turn)
    const a=choose(r.views[actor+1],turn)
    r=attempt(r.state,a,turn)
    assert.equal(r.error,undefined,JSON.stringify(a))
    invariant(r.views[0])
    for(let i=0;i<n;i++){
      const hand=r.views[i+1].hand
      assert.equal(hand.length,r.views[0].players[i].held)
      assert.equal(r.views[0].hand.length,0)
    }
  }
  assert.ok(r.out.scores?.some(x=>x>=15))
  assert.equal(r.state.steps%n,0)
  assert.equal(r.state.turn,null)
})
test('图录与来源逐一对应，所用作品均有开放记录和本地 JPEG',()=>{
  const root='media/gallery/'
  const docs=readdirSync(root).filter(f=>f.endsWith('.json'))
  assert.equal(docs.length,32)
  for(const filename of docs){
    const item=read(root+filename)
    assert.equal(item.isPublicDomain,true)
    assert.equal(item.objectID+'.json',filename)
    assert.match(item.objectURL,/^https:\/\/www.metmuseum.org\//)
    const bytes=readFileSync(root+item.objectID+'.jpg')
    assert.equal(bytes.readUInt16BE(),0xffd8)
    assert.equal(bytes.readUInt16BE(bytes.length-2),0xffd9)
  }
  for(const [id] of [...scenes.flat().filter(([n])=>n<910000),...portraits,[436489],[436896]])assert.ok(docs.includes(id+'.json'))
})


test('本地映射文件与所有牌背、头像、筹码和音效对应',()=>{
  const m=read('media/mapping.json')
  const files=[...m.gems,...m.chips.map(n=>'chip'+n+'.png'),...m.decks.map(n=>'cardBack_'+n+'5.png')]
  for(const name of files){
    assert.match(name,/^[A-Za-z0-9_]+\.(svg|png)$/)
    assert.ok(readFileSync('media/pieces/'+name).length>0)
  }
  assert.ok(0 in m.avatars)
  for(const id of Object.values({...m.avatars,...m.paintings,...m.cards})){
    assert.equal(typeof id,'number')
    assert.ok(readFileSync('media/gallery/'+id+'.jpg').length>0)
  }
  for(const name of ['chipsCollide1','chipsCollide2','cardSlide1','cardSlide3','cardPlace2'])
    assert.equal(readFileSync('media/sounds/'+name+'.ogg').subarray(0,4).toString(),'OggS')
})

test('牌库与 60 张发展牌一一对应，每次洗牌都保持费用、减免、声望和插图不变',async()=>{
  const {catalogue}=await import('./catalogue.js')
  const all=catalogue().flat()
  for(const property of ['id','art','name'])assert.equal(new Set(all.map(c=>c[property])).size,60)
  for(const row of catalogue()){
    assert.equal(row.length,20)
    for(let i=0;i<5;i++)assert.equal(row.filter(c=>c.color===i).length,4)
  }
  const index=Object.fromEntries(all.map(c=>[c.id,c]))
  for(let i=0;i<24;i++){
    const {state:s}=fresh()
    const active=[...s.rows,...s.decks].flat()
    assert.equal(new Set(active.map(c=>c.id)).size,60)
    for(const c of active)assert.deepEqual(c,index[c.id])
  }
})

test('38 张增补画按分组核验像素、格式、内容唯一性及获选三张样图的原始字节',async()=>{
  const {createHash}=await import('node:crypto')
  const references={
    910001:'efb606ec8e24467adf1c6208afaecc642bea3fba3c03b08b77b4fda2ea4b294d',
    920001:'85885ef1bd8c27f06b7702facd087de825ce2d0b49871214cc5e2ab58c010eee',
    930001:'d7eb92331bfd8058a05441980a7c9187608d01a67d9948e0b637e15f2ed02645'
  }
  const root='media/paintings/'
  const files=readdirSync(root).sort()
  const ids=scenes.map(row=>row.map(([id])=>id).filter(id=>id>=910001))
  assert.deepEqual(ids.map(group=>group.length),[13,13,12])
  assert.deepEqual(files,ids.flat().map(id=>id+'.png').sort())
  const seen=new Set()
  for(const id of ids.flat()){
    const bytes=readFileSync(root+id+'.png')
    assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
    assert.equal(bytes.readUInt32BE(16),1024,String(id))
    assert.equal(bytes.readUInt32BE(20),1536,String(id))
    assert.equal(bytes.subarray(-8,-4).toString(),'IEND')
    const hash=createHash('sha256').update(bytes).digest('hex')
    if(references[id])assert.equal(hash,references[id])
    assert.ok(!seen.has(hash))
    seen.add(hash)
  }
})
