import {z} from 'zod'
import {ensure} from './runtime.js'
import {packs,commissions} from './collection.js'
import {blank,position,total,invoice,config,validPick,qualify,reserveGift} from './model.js'
const obj=z.strictObject
const int=(a,b)=>z.int().min(a).max(b)
const seat=int(1,12), seatOrNull=seat.nullable()
const vector=z.array(int(0,80)).length(5), wallet=z.array(int(0,40)).length(6)
const id=z.string().regex(/^m[012][0-3][0-4]$/)
const pack=int(0,2)
const settings=obj({capacity:int(5,18),maxPick:int(1,5),storage:int(1,5),duplicates:z.boolean(),reserveGold:z.boolean(),rounds:int(0,50)})
const offer=obj({id,pack,color:int(0,4),name:z.string(),points:int(1,9),price:vector,art:z.int()})
const portrait=obj({art:z.int(),name:z.string(),need:vector,points:z.int()})
const player=obj({seat,wallet,discount:vector,score:z.int(),stock:z.array(offer),held:int(0,5),portraits:z.array(portrait)})
const actions={
  rules:{settings},collect:{take:wallet,give:wallet},reserve:{id},draw:{pack},
  purchase:{id,gold:vector},claim:{art:z.int()},pass:{},finish:{},vote:{yes:z.boolean()}
}
const action=z.discriminatedUnion('type',Object.entries(actions).map(([type,spec])=>obj({type:z.literal(type),...spec})))
const view=obj({
  players:z.array(player).min(2).max(4),turn:seatOrNull,round:z.int(),settings,
  hand:z.array(offer).max(5),bank:wallet,rows:z.array(z.array(offer.nullable()).length(5)).length(3),
  left:z.array(int(0,20)).length(3),portraits:z.array(portrait),votes:z.array(seat),steps:z.int(),
  events:z.array(obj({seat,round:z.int(),type:z.enum(Object.keys(actions)),name:z.string(),points:z.int(),
    delta:z.array(z.int()).length(6),source:z.string(),next:z.string()})).max(30)
})
function setup({seats}){
  ensure(seats.length>=2&&seats.length<=4&&seats.every((n,i)=>seat.safeParse(n).success&&n>(seats[i-1]??0)),'SEATS','需要 2–4 个不同的有效席位')
  const decks=packs()
  return {
    players:seats.map(seat=>({seat,wallet:blank(),score:0,discount:[0,0,0,0,0],stock:[],hand:[],portraits:[]})),
    turn:seats[0],round:1,steps:0,settings:{...config},rows:decks.map(d=>d.splice(-5)),decks,
    portraits:commissions(),bank:[...new Array(5).fill(2*seats.length+1),6],votes:[],events:[]
  }
}
function project(s,seat){
  const {turn,round,settings,rows,portraits,bank,votes,steps,events}=s
  return {turn,round,settings,rows,portraits,bank,votes,steps,events,
    hand:s.players.find(p=>p.seat===seat)?.hand??[],left:s.decks.map(d=>d.length),
    players:s.players.map(({hand,...pub})=>({...pub,held:hand.length}))}
}
function reduce(s,{seat,action:a}){
  const i=s.players.findIndex(p=>p.seat===seat),p=s.players[i]
  ensure(p,'FORBIDDEN','旁观不可操作')
  ensure(s.turn!==null,'FINISHED','本桌已结算')
  const end=()=>{s.turn=null;return {scores:s.players.map(p=>p.score)}}
  const event={type:a.type,seat,round:s.round,points:0,name:'',delta:blank(),source:'',next:''}
  const log=()=>{s.events.unshift(event);s.events.splice(30)}
  if(a.type==='vote'){
    ensure(s.votes.length&&!s.votes.includes(seat),'VOTE','当前无待确认请求')
    if(a.yes)s.votes.push(seat)
    else s.votes=[]
    event.name=a.yes?'同意结算':'继续对局'
    log()
    return s.votes.length===s.players.length?end():{}
  }
  ensure(s.turn===seat,'TURN','请等到你的回合')
  ensure(!s.votes.length,'VOTE','正在确认结算')
  if(a.type==='rules'){
    ensure(!s.steps&&i===0,'STARTED','首步行动后桌规锁定')
    s.settings=a.settings
    log()
    return {}
  }
  if(a.type==='finish'){
    ensure(s.steps>0,'EMPTY','尚未行动')
    s.votes=[seat]
    log()
    return {}
  }
  if(a.type==='collect'){
    const why=validPick(s,p,a.take,a.give)
    ensure(!why,'TOKENS',why)
    event.delta=a.take.map((v,j)=>v-a.give[j])
  }
  if(a.type==='claim'){
    const n=s.portraits.findIndex(x=>x.art===a.art)
    ensure(n>=0&&qualify(p,s.portraits[n]),'REQUIREMENTS','尚未满足此人物牌的减免条件')
    const person=s.portraits.splice(n,1)[0]
    p.portraits.push(person)
    event.points=person.points
    event.name=person.name
  }
  const hold=a.type==='reserve'||a.type==='draw'
  if(hold){
    ensure(p.hand.length<s.settings.storage,'FULL','预留区已满')
    if(reserveGift(s,p))event.delta[5]=1
  }
  if(a.type==='draw'){
    ensure(s.decks[a.pack].length,'EMPTY','此牌堆已空')
    p.hand.push(s.decks[a.pack].pop())
    // Deliberately omit all identity fields of a face-down card from the public log.
    event.source='deck-'+a.pack
  }
  if(a.type==='reserve'||a.type==='purchase'){
    const place=position(s,p.hand,a.id)
    ensure(place&&!(hold&&place.stored),'MISSING','找不到可操作的牌')
    const {card,row,index,stored}=place
    if(hold)p.hand.push(card)
    else{
      const q=invoice(p,card,a.gold)
      ensure(q.valid,'PAY','支付不足或抵扣超出费用')
      event.delta=q.payment.map(n=>n?-n:0)
      p.discount[card.color]++
      p.stock.push(card)
      event.points=card.points
    }
    event.source=card.id
    event.name=card.name
    if(stored)row.splice(index,1)
    else{
      const replacement=s.decks[card.pack].pop()??null
      row[index]=replacement
      event.next=replacement?.id??''
    }
  }
  event.delta.forEach((n,j)=>{s.bank[j]-=n;p.wallet[j]+=n})
  ensure(total(p.wallet)<=s.settings.capacity&&[...s.bank,...p.wallet].every(n=>n>=0),'TOKENS','筹码结余不正确')
  p.score+=event.points
  log()
  s.steps++
  const next=(i+1)%s.players.length
  if(next===0){
    if((s.settings.rounds&&s.round>=s.settings.rounds)||!s.rows.flat().some(Boolean)&&!s.players.some(p=>p.hand.length))return end()
    s.round++
  }
  s.turn=s.players[next].seat
  return {}
}
export default {min:2,max:4,setup,reduce,project,action,view}

