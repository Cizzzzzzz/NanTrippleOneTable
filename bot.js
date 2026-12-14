import {colors,effect} from './cards.js'

// Only the same personal projection a human seat receives may be used here.
export function decide(d,seat){
  if(d.loose!==null)return {type:d.loose===seat?'signal':'catch'}
  if(d.phase==='challenge')return {type:d.players.find(p=>p.seat===d.pending.from).count>=4?'challenge':'accept'}
  if(d.phase==='exchange'){
    const other=d.players.find(p=>p.seat===d.pending.from)
    return {type:other.count<=d.hand.length?'agree':'decline'}
  }
  const available=d.hand.filter(c=>d.legal.includes(c.id))
  if(!available.length)return {type:'draw'}
  const size=color=>d.hand.filter(c=>c.color===color).length
  const color=[...colors].sort((a,b)=>size(b)-size(a))[0]
  const rank=c=>c.color==='x'?(c.kind==='four'?0:1):c.kind.length>1?20:2+size(c.color)
  const c=available.sort((a,b)=>rank(b)-rank(a))[0]
  const a={type:'play',id:c.id}
  if(c.color==='x')a.color=color
  if(effect(c,d.set)==='swap'&&d.hand.length>1){
    const other=d.players.filter(p=>p.seat!==seat).sort((a,b)=>a.count-b.count)[0]
    if(other.count<=d.hand.length-1)a.target=other.seat
  }
  if(d.hand.length===2)a.signal=true
  return a
}
