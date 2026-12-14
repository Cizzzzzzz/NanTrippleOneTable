export const titles=['钻石','蓝宝石','祖母绿','红宝石','玛瑙','黄金']
export const shops=['产地','航路','商埠']
export const blank=()=>Array(6).fill(0)
export const total=xs=>xs.reduce((a,b)=>a+b,0)
export const config={maxPick:3,duplicates:true,capacity:10,storage:3,reserveGold:true,rounds:12}
export function identity(view,seat){
  const player=view.players.find(p=>p.seat===seat)
  if(view.me.seat===seat && (!player||player.id===view.me.id))return view.me
  return player
}
export function permits(v){
  return v.status==='active'&&v.canAct&&v.me.seat!==null&&
    v.players.some(p=>p.seat===v.me.seat&&p.id===v.me.id)
}
export function position(d,hand,id){
  for(const row of d.rows){
    const i=row.findIndex(c=>c?.id===id)
    if(i>=0)return {card:row[i],row,index:i,stored:false}
  }
  const i=hand.findIndex(c=>c.id===id)
  return i<0?null:{card:hand[i],row:hand,index:i,stored:true}
}
export function invoice(p,card,gold){
  const due=card.price.map((n,i)=>Math.max(0,n-p.discount[i]))
  const required=due.map((n,i)=>Math.max(0,n-p.wallet[i]))
  const use=gold??required
  const payment=[...due.map((n,i)=>n-use[i]),total(use)]
  const short=payment.map((n,i)=>Math.max(0,n-p.wallet[i]))
  const valid=use.every((n,i)=>n>=required[i]&&n<=due[i])&&total(short)===0
  return {due,required,use,payment,short,valid}
}
export function validPick(d,p,take,give){
  if(total(take)+total(give)===0)return '请选择筹码'
  if(take[5])return '黄金只能通过预留获得'
  if(total(take)>d.settings.maxPick)return '本桌一次最多拿 '+d.settings.maxPick+' 枚'
  if(!d.settings.duplicates&&take.some(n=>n>1))return '本桌只允许拿取不同颜色'
  if(take.some((n,i)=>n>d.bank[i]))return '库存不足'
  if(give.some((n,i)=>n>p.wallet[i]))return '退回的筹码超过持有量'
  if(give.some((n,i)=>n&&take[i]))return '不能同时拿取和退回同色筹码'
  const excess=total(p.wallet)+total(take)-total(give)-d.settings.capacity
  if(excess>0)return '请从手中退回 '+excess+' 枚'
  return ''
}
export const qualify=(p,portrait)=>portrait.need.every((n,i)=>n<=p.discount[i])
export const reserveGift=(s,p)=>!!(s.settings.reserveGold&&s.bank[5]&&total(p.wallet)<s.settings.capacity)
