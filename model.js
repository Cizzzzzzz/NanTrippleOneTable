export const titles=['钻石','蓝宝石','祖母绿','红宝石','玛瑙','黄金']
export const shops=['Ⅰ','Ⅱ','Ⅲ']
export const blank=()=>Array(6).fill(0)
export const total=xs=>xs.reduce((a,b)=>a+b,0)
export const config=Object.freeze({capacity:10,storage:3,target:15})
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
export const goldToken=()=>[0,0,0,0,0,1]
export const reserveGift=d=>d.bank[5]>0
export const returnCount=(p,take)=>Math.max(0,total(p.wallet)+total(take)-config.capacity)
export function checkReturn(p,take,give){
  const count=returnCount(p,take)
  if(total(give)!==count)return count?'请选择退回 '+count+' 枚筹码':'未超过持有上限，不能退筹'
  if(give.some((n,i)=>n>p.wallet[i]+take[i]))return '退回的筹码超过持有量'
  return ''
}
export function availablePicks(bank){
  const colors=[0,1,2,3,4].filter(i=>bank[i]>0)
  const out=[]
  function add(start,indices){
    if(indices.length===Math.min(3,colors.length)){
      if(indices.length)out.push(blank().map((_,i)=>Number(indices.includes(i))))
      return
    }
    for(let j=start;j<colors.length;j++)add(j+1,[...indices,colors[j]])
  }
  add(0,[])
  for(const i of colors)if(bank[i]>=4)out.push(blank().map((_,j)=>i===j?2:0))
  return out
}
export function pickProblem(d,take,partial=false){
  if(take[5])return '黄金只能通过预留获得'
  if(take.some((n,i)=>n>d.bank[i]))return '库存不足'
  if(take.some((n,i)=>n===2&&d.bank[i]<4))return '拿同色两枚前，池中至少要有四枚'
  if(!availablePicks(d.bank).some(option=>take.every((n,i)=>partial?n<=option[i]:n===option[i])))
    return '选三种各一枚或同色两枚'
  return ''
}
export function validPick(d,p,take,give){
  return pickProblem(d,take)||checkReturn(p,take,give)
}
export function comparePlayers(a,b){
  return b.score-a.score||a.stock.length-b.stock.length
}
export const qualify=(p,portrait)=>portrait.need.every((n,i)=>n<=p.discount[i])
