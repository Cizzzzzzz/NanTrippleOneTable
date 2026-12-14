import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {run} from './runtime.js'
import game from './rules.js'
import {config,invoice,identity,permits,blank,total} from './model.js'
import {localTable} from './host.js'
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
    assert.equal(bank[j]+total(players.map(p=>p.wallet[j])),j===5?6:players.length*2+1)
  }
  for(const p of players){
    assert.ok(total(p.wallet)<=settings.capacity&&p.wallet.every(n=>n>=0))
    assert.ok(p.held<=settings.storage)
    assert.equal(p.score,total([...p.stock,...p.portraits].map(c=>c.points)))
    assert.equal(total(p.discount),p.stock.length)
  }
}
test('独立 60 张商贸牌，开局每区五幅不同画面，席位可以不连续',()=>{
  for(const group of [[1,3],[2,3,8],[2,4,9,12]]){
    const {state:s,views}=fresh(group)
    invariant(views[0])
    assert.equal(views.length,group.length+1)
    assert.equal(s.turn,group[0])
    assert.equal(new Set([...s.rows,...s.decks].flat().map(c=>c.id)).size,60)
    for(const row of s.rows)assert.equal(new Set(row.map(c=>c.art)).size,5)
    assert.equal(move(s,pass).turn,group[1])
  }
  for(const bad of [[1],[1,1],[0,1],[1,13],[2,1],[1,2,3,4,5]])assert.throws(()=>fresh(bad),{code:'SEATS'})
})
test('拒绝旁观者、空席、越权、冒用身份和畸形动作',()=>{
  const {state:s}=fresh()
  reject(s,pass,'FORBIDDEN',null)
  reject(s,pass,'FORBIDDEN',2)
  reject(s,pass,'TURN',3)
  for(const a of [{...pass,seat:1},{...draw,pack:3},{type:'win'},collect([1,1]),collect([-1,0,0,0,0,0]),rules({storage:6}),{...buy(s.rows[0][0]),gold:[.1,0,0,0,0]}])reject(s,a,'INVALID')
  reject(s,{type:'finish'},'EMPTY')
  reject(s,{type:'vote',yes:true},'VOTE')
})
test('开局桌规锁定，同色限制、库存、黄金与持有上限均由规则校验',()=>{
  const s=move(fresh().state,rules({capacity:5,duplicates:false}))
  for(const take of [blank(),[2,0,0,0,0,0],[0,0,0,0,0,1],[1,1,1,1,0,0]])reject(s,collect(take),'TOKENS')
  let t=move(s,collect([1,1,1,0,0,0]))
  t=move(t,pass)
  reject(t,rules({}),'STARTED')
  reject(t,collect([1,1,1,0,0,0]),'TOKENS')
  reject(t,collect([0,1,0,0,0,0],[0,1,0,0,0,0]),'TOKENS')
  reject(t,collect(blank(),[0,0,0,1,0,0]),'TOKENS')
  t=move(t,collect([0,1,1,1,0,0],[1,0,0,0,0,0]))
  assert.deepEqual(t.players[0].wallet,[0,2,2,1,0,0])
  t=move(move(t,pass),draw)
  assert.equal(t.bank[5],6)
  const x=move(fresh().state,rules({maxPick:5}))
  reject(move(x,collect([5,0,0,0,0,0])),collect([1,0,0,0,0,0]),'TOKENS')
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
test('空堆拒绝暗抽，明牌移出后空位保留，预留数量上限有效',()=>{
  const s=move(fresh().state,rules({storage:1,reserveGold:false}))
  s.decks[0]=[]
  reject(s,draw,'EMPTY')
  const t=move(s,{type:'reserve',id:s.rows[0][0].id})
  assert.equal(t.rows[0][0],null)
  assert.equal(t.bank[5],6)
  reject(move(t,pass),{...draw,pack:1},'FULL')
})
test('明牌补位、不能透支黄金、支付预留牌与永久减免',()=>{
  const {state:s}=fresh()
  const c=s.rows[0].at(-1),i=c.price.indexOf(1)
  reject(s,buy(c),'PAY')
  const reserved=move(s,{type:'reserve',id:c.id})
  assert.deepEqual(reserved.rows[0].at(-1),s.decks[0].at(-1))
  const one=blank();one[i]=1
  const t=move(move(move(reserved,pass),collect(one)),pass)
  reject(t,buy(c,c.price),'PAY')
  reject(t,{type:'reserve',id:c.id},'MISSING')
  const q=invoice(t.players[0],c)
  assert.equal(total(q.use),1)
  const u=move(t,buy(c,q.use))
  assert.deepEqual(t.rows,u.rows)
  assert.deepEqual(u.players[0].wallet,blank())
  assert.deepEqual(u.bank,s.bank)
  assert.equal(u.players[0].score,c.points)
  assert.equal(u.players[0].discount[c.color],1)
  assert.equal(u.players[0].hand.length,0)
  const price=blank().slice(0,5);price[c.color]=1
  assert.ok(invoice(u.players[0],{price}).valid)
  assert.equal(invoice(u.players[0],{price},price).valid,false)
})
test('玩家可以选择保留有色筹码，用黄金支付，市集只补一张',()=>{
  const s=fresh().state,c=s.rows[0][4],gold=blank().slice(0,5)
  gold[c.price.indexOf(1)]=1
  const p=s.players[0]
  p.wallet=[...c.price,1]
  s.bank=s.bank.map((x,i)=>x-p.wallet[i])
  const u=move(s,buy(c,gold))
  assert.deepEqual(u.players[0].wallet,[...gold,0])
  assert.equal(u.decks[0].length,14)
  assert.equal(u.events[0].next,s.decks[0].at(-1).id)
})
test('人物牌要求永久减免，奖励只能领取一次',()=>{
  const {state:s}=fresh()
  const c=s.portraits[0],claim={type:'claim',art:c.art}
  reject(s,claim,'REQUIREMENTS')
  s.players[0].discount=c.need
  const t=move(s,claim)
  assert.equal(t.players[0].score,c.points)
  assert.deepEqual(t.players[0].discount,c.need)
  assert.equal(t.portraits.length,2)
  reject(move(t,pass),claim,'REQUIREMENTS')
})
test('表决锁住行动，可否决或全员结算，结束后不可操作',()=>{
  const start=move(fresh([1,2,4]).state,pass)
  const finish={type:'finish'},yes={type:'vote',yes:true}
  const s=move(start,finish)
  reject(s,pass,'VOTE')
  reject(s,yes,'VOTE')
  const t=move(s,{...yes,yes:false},4)
  assert.equal(t.turn,2)
  assert.deepEqual(t.votes,[])
  const u=move(move(t,finish),yes,4)
  reject(u,yes,'VOTE',4)
  const done=attempt(u,yes,1)
  assert.deepEqual(done.out.scores,[0,0,0])
  assert.equal(done.state.turn,null)
  reject(done.state,pass,'FINISHED',2)
})
test('轮数截止按实际席位顺序结算，耗尽市集自动结束',()=>{
  const t=move(fresh([2,4]).state,rules({rounds:1}))
  assert.equal(move(t,pass).turn,4)
  assert.deepEqual(attempt(move(t,pass),pass).out.scores,[0,0])
  const s=fresh().state
  s.rows.forEach(x=>x.fill(null))
  s.decks=[[],[],[]]
  assert.deepEqual(attempt(move(s,pass),pass).out.scores,[0,0])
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
for(const n of [2,3,4])test(n+' 席完整对局，逐步校验资源守恒、声望与私密视图',()=>{
  const t=localTable(manifest,n,true)
  t.request(1,'demo','claim')
  const snap=()=>t.request(1,'demo','view')
  const send=action=>{
    const r=t.request(1,'demo','act',{window:snap().window,commandId:crypto.randomUUID(),action})
    assert.equal(r.error,undefined)
  }
  send(rules({rounds:15}))
  for(let i=0;i<15;i++){
    const d=snap().data
    const p=d.players[0]
    assert.equal(d.turn,1)
    const card=d.rows.flat().find(c=>c&&invoice(p,c).valid)
    if(card)send(buy(card,invoice(p,card).use))
    else{
      const give=blank(),take=blank()
      if(total(p.wallet)>7)give[p.wallet.indexOf(Math.max(...p.wallet))]=1
      else for(let j=0;j<5&&total(take)<3;j++)if(d.bank[j])take[j]++
      send(total(give)+total(take)?collect(take,give):pass)
    }
    invariant(snap().data)
    for(let j=1;j<n;j++){
      assert.equal(t.thinking(),t.seats[j])
      t.advance()
      const view=t.request(null,'observer','view').data
      assert.deepEqual(view.hand,[])
      invariant(view)
    }
    assert.ok(!t.thinking())
  }
  const end=snap()
  assert.equal(end.data.steps,n*15)
  assert.equal(end.status,'finished')
  assert.equal(end.canAct,false)
  assert.deepEqual(end.results,end.data.players.map(({seat,score})=>({seat,score})))
  assert.equal(end.data.events.length,30)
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

test('牌库与 60 张商贸牌一一对应，每次洗牌都保持费用、减免、声望和插图不变',async()=>{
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

test('不设轮数时，通过合法拿取和购买走完 60 张商贸牌、全部人物与末位结算',()=>{
  let s=move(fresh().state,rules({rounds:0}))
  const purchased=new Set()
  let target
  for(let step=0;step<450&&s.turn!==null;step++){
    const p=s.players[0]
    let a=pass
    if(s.turn===1){
      const portrait=s.portraits.find(c=>c.need.every((n,j)=>n<=p.discount[j]))
      const available=s.rows.flat().filter(Boolean)
      if(!target)target=available.sort((a,b)=>total(invoice(p,a).required)-total(invoice(p,b).required))[0]
      if(portrait)a={type:'claim',art:portrait.art}
      else if(target){
        const bill=invoice(p,target)
        if(bill.valid){
          a=buy(target,bill.use)
          assert.ok(!purchased.has(target.id))
          purchased.add(target.id)
          target=null
        }else{
          const take=blank()
          bill.required.forEach((n,i)=>{take[i]=Math.min(n,s.settings.maxPick-total(take))})
          a=collect(take)
        }
      }
    }
    const r=attempt(s,a)
    assert.ok(!r.error,JSON.stringify(r.error))
    s=r.state
    invariant(r.views[0])
    if(s.turn===null)assert.deepEqual(r.out.scores,[s.players[0].score,0])
  }
  assert.equal(s.turn,null)
  assert.equal(purchased.size,60)
  assert.deepEqual(s.decks,[[],[],[]])
  assert.equal(s.rows.flat().filter(Boolean).length,0)
  assert.equal(s.players[0].portraits.length,3)
  assert.deepEqual(s.players[0].discount,[12,12,12,12,12])
  assert.equal(s.players[0].score,146)
})

test('默认桌规 12 轮，2 到 4 席自动在末席结算',()=>{
  for(const n of [2,3,4]){
    const t=localTable(manifest,n,true)
    const snap=()=>t.request(1,'initial','view')
    t.request(1,'initial','claim')
    assert.equal(snap().data.settings.rounds,12)
    for(let round=1;round<=12;round++){
      const v=snap()
      assert.equal(v.data.round,round)
      assert.equal(v.status,'active')
      const commandId=crypto.randomUUID()
      assert.ok(!t.request(1,'initial','act',{commandId,window:v.window,action:pass}).error)
      for(let j=1;j<n;j++)t.advance()
      invariant(snap().data)
    }
    assert.equal(snap().status,'finished')
    assert.equal(snap().data.steps,12*n)
    assert.equal(snap().results.length,n)
  }
})

