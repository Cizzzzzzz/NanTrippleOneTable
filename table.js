// Original coastal-city board. All prices, printing, event copy and names are
// project data. The display and the authoritative worker share this module.
export const pad=n=>String(n).padStart(2,'0')
export const money=n=>'¥'+n.toLocaleString('zh-CN')
export function nameOf(v,s){
  if(s===0)return '银行'
  const person=v.players.find(p=>p.seat===s)
  if(!person)return '旁观者'
  const duplicate=person.name==='银行'||v.players.some(p=>p.name===person.name&&p.seat!==s)
  return person.name+(duplicate?'（'+s+'席）':'')
}
export const colorOf=(v,s)=>'c'+v.players.findIndex(p=>p.seat===s)
export const districts=[
  ['榕城','#da8774',100,50],['西堤','#65bfe1',140,70],
  ['云台','#f1b435',180,90],['文昌','#b487d6',220,110],
  ['青浦','#43b894',260,130],['海湾','#ed7579',300,150],
  ['星洲','#598be1',340,170],['市铁','#51696a',200,0],['公用事业','#8c9780',150,0]
]
const lot=(name,g,extra=0)=>({name,kind:'lot',g,price:districts[g][2]+extra})
const station=name=>({...lot(name,7),kind:'rail'})
const news={name:'城市快报',kind:'news'}
const fund={name:'社区基金',kind:'fund'}
const utility=(name,icon)=>({name,kind:'utility',icon,g:8,price:150})
const fee=(name,amount)=>({name,amount,kind:'tax'})
export const board=[
  lot('榕巷',0),lot('茶亭街',0,20),news,lot('柳堤',1),utility('电力局','power'),
  {name:'市政厅',kind:'start'},lot('望江街',1,20),station('江北站'),lot('云山路',2),lot('朝阳里',2,20),
  {name:'监狱',kind:'jail',caption:'探监'},lot('松园',2,40),fund,lot('书院路',3),lot('长乐巷',3,20),
  fee('市政税',100),lot('学府街',3,40),{name:'停车场',kind:'parking',caption:'免费'},
  station('西城站'),lot('荷塘',4),lot('清溪路',4,20),news,lot('金帆街',5),lot('滨海路',5,20),
  lot('日光湾',5,40),utility('自来水厂','water'),fee('物业税',80),{name:'前往监狱',kind:'arrest',caption:'直接入狱'},
  lot('星洲大道',6),fund,station('东岸站'),lot('环岛路',6,20),news,lot('明珠路',6,40)
]
export const START=board.findIndex(x=>x.kind==='start')
export const JAIL=board.findIndex(x=>x.kind==='jail')
export const settings={initial:1500,salary:200,houses:32,hotels:12,openBid:10,bail:50}
export const groups=districts.map((_,g)=>board.flatMap((b,i)=>b.g===g?[i]:[]))
export const railRents=[30,75,165]
for(const b of board){
  if(!b.price)continue
  b.loan=b.price/2
  b.interest=Math.ceil(b.loan/10)
  b.redeem=b.loan+b.interest
  b.build=districts[b.g][3]
  if(b.kind==='lot')b.rents=[.10,.32,.78,1.65,2.55,3.65].map(x=>Math.round(b.price*x))
}
const destination=name=>board.findIndex(b=>b.name===name)
export const decks={news:'城市快报',fund:'社区基金'}
export const cards=[
  {deck:'news',title:'市集散场',text:'后退两格',steps:-2},
  {deck:'news',title:'水上巴士',text:'前进五格',steps:5},
  {deck:'news',title:'转乘快线',text:'前往东岸站',to:destination('东岸站')},
  {deck:'news',title:'踏青日',text:'前往松园',to:destination('松园')},
  {deck:'news',title:'办事预约',text:'前往市政厅',to:START},
  {deck:'news',title:'海风音乐会',text:'前往日光湾',to:destination('日光湾')},
  {deck:'news',title:'入狱通知',text:'直接入狱，不领薪资',jail:true},
  {deck:'news',title:'出狱卡',text:'保留此卡，可使用或交易',pass:true},
  {deck:'fund',title:'旧书市集',text:'摊位结余',cash:60},
  {deck:'fund',title:'社区义演',text:'赞助剧场',cash:-45},
  {deck:'fund',title:'水管维修',text:'支付抢修费',cash:-85},
  {deck:'fund',title:'青年设计奖',text:'领取设计奖金',cash:110},
  {deck:'fund',title:'防汛筹款',text:'缴纳堤岸维护费',cash:-70},
  {deck:'fund',title:'信用分红',text:'收到银行分红',cash:95},
  {deck:'fund',title:'出狱卡',text:'保留此卡，可使用或交易',pass:true}
]
export const grid=[]
for(let i=1;i<=11;i++)grid.push([i,1])
for(let i=2;i<=8;i++)grid.push([11,i])
for(let i=10;i>=1;i--)grid.push([i,8])
for(let i=7;i>1;i--)grid.push([1,i])
export const living=s=>s.players.filter(p=>!p.out)
export const player=(s,seat)=>s.players.find(p=>p.seat===seat)
export const activeSeat=s=>s.winner??s.auction?.next??s.trade?.other??s.debt?.debtor??s.inherit?.seat??s.claim?.owner??s.turn
export const canOffer=(s,seat)=>!player(s,seat)?.out&&(['roll','end','purchase'].includes(s.phase)||s.phase==='debt'&&s.debt.debtor===seat)
export const passName=i=>decks[cards[i].deck]+'出狱卡'
export const titles=(s,seat)=>s.lands.flatMap((l,i)=>l.owner===seat?[i]:[])
export function utilityRate(s,i){
  const owner=s.lands[i].owner
  return owner&&groups[board[i].g].every(j=>s.lands[j].owner===owner)?10:4
}
export function rent(s,i,points=0){
  const l=s.lands[i],b=board[i]
  if(!l.owner||l.mortgaged)return 0
  const group=groups[b.g]
  const n=group.filter(j=>s.lands[j].owner===l.owner).length
  if(b.kind==='rail')return railRents[n-1]
  if(b.kind==='utility')return utilityRate(s,i)*points
  return l.level?b.rents[l.level]:b.rents[0]*(n===group.length?2:1)
}
export function stock(s){
  let {houses,hotels}=settings
  for(const l of s.lands){if(l.level===5)hotels--;else houses-=l.level}
  return {houses,hotels}
}
export function controls(s,seat,i){
  const b=board[i],l=s.lands[i],p=player(s,seat)
  if(!p||p.out||l.owner!==seat||!canOffer(s,seat))return {}
  const family=groups[b.g].map(j=>s.lands[j])
  const clear=family.every(j=>!j.level)
  const full=family.every(j=>j.owner===seat&&!j.mortgaged)
  const {houses,hotels}=stock(s)
  return {
    build:!s.debt&&b.kind==='lot'&&full&&p.cash>=b.build&&l.level<5&&
      family.every(j=>j.level>=l.level)&&(l.level===4?hotels>0:houses>0),
    sell:l.level>0&&family.every(j=>j.level<=l.level)&&(l.level!==5||houses>=4),
    clearGroup:s.debt?.debtor===seat&&l.level===5&&houses<4,
    mortgage:!l.mortgaged&&clear,
    redeem:!s.debt&&l.mortgaged&&p.cash>=b.redeem,
    trade:clear
  }
}
export const buildingLots=(s,seat,hotel)=>titles(s,seat).filter(i=>
  (s.lands[i].level===4)===hotel&&controls(s,seat,i).build)
export const canBid=(s,seat)=>{
  const a=s.auction,p=player(s,seat)
  return !!(a&&p&&!p.out&&p.cash>=Math.max(settings.openBid,a.price+1)&&a.leader!==seat&&
    !a.passed.includes(seat)&&(!a.supply||((a.leader||s.lands[a.at].owner!==seat)&&a.targets.some(t=>t.seat===seat))))
}
export const transferable=(s,i)=>!s.inherit?.lots.includes(i)&&groups[board[i].g]?.every(j=>!s.lands[j].level)
export function liquid(s,seat){
  return player(s,seat).cash+titles(s,seat).reduce((n,i)=>{
    const l=s.lands[i],b=board[i]
    return n+(l.mortgaged?0:b.loan)+l.level*b.build/2
  },0)
}
export const path=(at,steps)=>Array.from({length:Math.abs(steps)},(_,i)=>(at+(i+1)*Math.sign(steps)+board.length)%board.length)
export function describeCard(c){
  return c.text+(c.cash?' '+(c.cash>0?'+':'−')+money(Math.abs(c.cash)):'')
}
