import host from '/config.js'
import {tabletop,reveal} from './gestures.js'
import {connect} from './sdk/client.js'
import {session} from './ui.js'
import {draw,describe,my,local,resourceURL} from './board.js'
import {panel} from './panels.js'
import {blank,total,invoice,position,validPick,titles,shops} from './model.js'

const $=q=>document.querySelector(q)
const root=$('#table'),dialog=$('dialog'),toast=$('output')
const o={pack:0,panel:'',take:blank(),give:blank(),sound:true}
let state,stamp='',lastSheet='',timer
function message(str){
  toast.textContent=str
  toast.classList.add('visible')
  clearTimeout(timer)
  timer=setTimeout(()=>toast.classList.remove('visible'),2600)
}
const touch=tabletop(root,{
  state:()=>state,
  change:adjust,
  inspect:(key,reserving)=>{
    sound('cardSlide3')
    show(key)
    if(reserving&&key.startsWith('card:'))dialog.querySelector('[data-op^="reserve:"]')?.focus()
  }
})
const sounds=new Map()
function sound(key){
  if(!local||!o.sound)return
  if(!sounds.has(key))sounds.set(key,new Audio(resourceURL('sounds/'+key+'.ogg')))
  const track=sounds.get(key)
  track.volume=.28
  track.currentTime=0
  track.play().catch(()=>{})
}
function clear(){o.take=blank();o.give=blank()}
function close(){
  o.panel='';o.gold=undefined;lastSheet=''
  if(dialog.open)dialog.close()
  dialog.replaceChildren()
}
function show(key){
  if(o.panel!==key)o.gold=undefined
  o.panel=key
  const html=panel(state,o)
  if(!html)return close()
  if(dialog.open&&lastSheet===html)return
  const scroll=dialog.open?dialog.scrollTop:0
  dialog.innerHTML=lastSheet=html
  if(!dialog.open)dialog.showModal()
  dialog.scrollTop=scroll
}
function flight(node,from,to,delay=0){
  if(!node||!from?.width||!to?.width||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const copy=node.cloneNode(true)
  for(const item of [copy,...copy.querySelectorAll('[data-op]')]){
    item.removeAttribute('data-op');item.removeAttribute('data-card')
  }
  copy.classList.add('fly')
  const color=node.closest('.token')?.dataset.op?.split(':')[1]
  if(color!==undefined)copy.classList.add('c'+color)
  copy.setAttribute('aria-hidden','true')
  copy.inert=true
  document.body.append(copy)
  const x=to.left-from.left+(to.width-from.width)/2,y=to.top-from.top+(to.height-from.height)/2
  const frames=[[0,0,1,1,0],[x*.52,y*.52-47,.86,1,-7],[x,y,.32,0,4]].map(([dx,dy,k,opacity,r])=>({
    left:from.left+'px',top:from.top+'px',width:from.width+'px',height:from.height+'px',
    opacity,transform:'translate('+dx+'px,'+dy+'px) rotate('+r+'deg) scale('+k+')'
  }))
  copy.animate(frames,{duration:570,delay,easing:'cubic-bezier(.24,.65,.3,1)',fill:'both'}).finished.finally(()=>copy.remove())
}
function updateEffects(prev,v){
  if(!prev||prev.matchId!==v.matchId||prev.me.id!==v.me.id||prev.me.seat!==v.me.seat||prev.window+1!==v.window)return ()=>{}
  const e=v.data.events[0]
  if(!e)return ()=>{}
  const source=e.type==='draw'?$('#table [data-op="deck:'+e.source.at(-1)+'"]'):
    e.source?$('#table [data-card="'+e.source+'"]'):null
  const before=source?.getBoundingClientRect()
  return ()=>{
    const actor=$('#table [data-seat="'+e.seat+'"]')
    const own=e.seat===v.me.seat
    const reserve=['reserve','draw'].includes(e.type)
    const target=own&&reserve?[...root.querySelectorAll('.slots .mini')].at(-1):actor
    const to=target?.getBoundingClientRect()
    const showing=own&&e.type==='draw'&&reveal(prev,v,before,to)
    if(!showing&&source)flight(source,before,to)
    if(e.next&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const slot=$('#table [data-card="'+e.next+'"]')
      if(slot){
        const dx=$('.market .deck').getBoundingClientRect().left-slot.getBoundingClientRect().left
        slot.animate([{transform:'translateX('+dx+'px) rotateY(110deg)',opacity:0},{transform:'none',opacity:1}],{duration:480,easing:'ease-out'})
      }
    }
    if(reserve||e.type==='purchase')sound('cardPlace2')
    else if(e.type==='collect')sound('chipsCollide1')
    e.delta.forEach((n,i)=>{
      if(!n)return
      const token=$('#table .token.c'+i+' .piece')
      const pocket=actor?.querySelector('[data-bal="'+i+'"]')
      const a=token.getBoundingClientRect(),b=(pocket?.offsetWidth?pocket:actor)?.getBoundingClientRect()
      for(let j=0;j<Math.abs(n);j++)flight(token,n>0?a:b,n>0?b:a,j*80)
    })
    if(own){
      const paid=describe(e.delta.map(x=>Math.min(0,x))),got=describe(e.delta.map(x=>Math.max(0,x)))
      const text={purchase:'购入 '+e.name+' · +'+e.points+' 声望'+(paid?' · 支付 '+paid:''),
        claim:'领取 '+e.name+' · +'+e.points+' 声望',reserve:'已预留 '+e.name,draw:'暗抽 '+v.data.hand.at(-1)?.name,
        collect:[got?'获得 '+got:'',paid?'退回 '+paid:''].filter(Boolean).join(' · '),rules:'桌规已同步'}
      if(text[e.type])message(text[e.type])
    }
  }
}
function render(next){
  const prev=state?.v,v=next.v
  state=next
  if(!v)return
  const changed=!prev||prev.window!==v.window||prev.status!==v.status||prev.matchId!==v.matchId||prev.me.id!==v.me.id||prev.me.seat!==v.me.seat
  if(changed||!next.mine){
    if(changed||!next.online||!v.canAct)document.querySelectorAll('.reveal').forEach(n=>n.remove())
    if(prev&&(prev.me.id!==v.me.id||prev.me.seat!==v.me.seat||prev.matchId!==v.matchId)){
      document.querySelectorAll('.fly').forEach(n=>n.remove())
      toast.classList.remove('visible')
      toast.textContent=''
    }
    clear()
    if(changed&&o.panel!=='history'&&o.panel!=='rules'||!next.mine&&['trade','options','more'].includes(o.panel))close()
  }
  const key=JSON.stringify([next,o.pack,o.take,o.give,o.sound])
  if(key!==stamp){
    touch.stop()
    const animate=updateEffects(prev,v)
    const focus=document.activeElement?.dataset.op
    root.innerHTML=draw(next,o)
    if(focus&&!dialog.open)root.querySelector('[data-op="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true})
    stamp=key
    animate()
  }
  if(changed&&v.status!=='active')show('result')
  else if(o.panel)show(o.panel)
}
const sdk=connect({host,onView:v=>app.accept(v),onStatus:value=>app.change(value)})
const app=session(sdk,render,message)
sdk.connected.catch(e=>message(e.message))
addEventListener('online',()=>app.change(true))
addEventListener('offline',()=>app.change(false))
addEventListener('pagehide',e=>{if(!e.persisted)sdk.close()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state?.v)app.refresh()})
dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const b=dialog.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()
})
addEventListener('keydown',e=>{
  if(!dialog.open&&state?.v){
    if(e.key==='Escape'){
      if(touch.active())return touch.stop()
      clear();render(state)
    }
    if(['ArrowLeft','ArrowRight'].includes(e.key)){o.pack=(o.pack+(e.key==='ArrowRight'?1:2))%3;render(state)}
  }
})
function send(action){close();app.act(action)}
function adjust(i,n){
  if(n>0){
    if(o.give[i])o.give[i]--
    else{
      const take=[...o.take];take[i]++
      const d=state.v.data
      const error=validPick(d,my(state.v),take,o.give)
      if(error&&!error.startsWith('请从手中'))return message(error)
      o.take=take
    }
  }else if(o.take[i])o.take[i]--
  else if(o.give[i]<my(state.v).wallet[i])o.give[i]++
  else return message('没有更多可退回的'+titles[i])
  sound('chipsCollide2')
  render(state)
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-op]')
  if(!state?.v||!btn||btn.disabled)return
  const key=btn.dataset.op
  const [op,arg]=key.split(':')
  const {v,mine}=state,d=v.data,p=my(v)
  switch(op){
    case 'back':return sdk.back().catch(e=>message(e.message))
    case 'close':return close()
    case 'sync':return app.refresh()
    case 'retry':return app.act(null,true)
    case 'sound':o.sound=!o.sound;sound('cardSlide1');return render(state)
    case 'tab':{
      if(o.pack!==+arg){
        o.pack=+arg;sound('cardSlide1');render(state)
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('.market').animate([{opacity:.35,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:220})
      }
      return
    }
    case 'yes':case 'no':return send({type:'vote',yes:op==='yes'})
    case 'card':case 'deck':case 'portrait':sound('cardSlide3');return show(key)
    case 'history':case 'rules':case 'options':case 'profile':case 'more':
    case 'observer':case 'overview':case 'trade':case 'how':case 'result':return show(key)
  }
  if(op==='token'&&+arg===5)return message(d.settings.reserveGold?'黄金通过预留获得，可代替任一颜色支付':'本桌已关闭预留赠金')
  if(!mine)return
  switch(op){
    case 'save':{
      const settings={}
      for(const el of dialog.querySelectorAll('[name]'))settings[el.name]=el.type==='checkbox'?el.checked:+el.value
      return send({type:'rules',settings})
    }
    case 'token':case 'inc':case 'undoGive':return adjust(+arg,1)
    case 'dec':case 'remove':return adjust(+arg,-1)
    case 'clear':clear();close();return render(state)
    case 'take':return send({type:'collect',take:o.take,give:o.give})
    case 'reserve':return send({type:op,id:arg})
    case 'draw':return send({type:op,pack:+arg})
    case 'claim':return send({type:op,art:+arg})
    case 'less':case 'moreGold':case 'pay':{
      const place=position(d,d.hand,o.panel.split(':')[1])
      if(!place)return close()
      const use=invoice(p,place.card,o.gold).use
      if(op==='pay')return send({type:'purchase',id:place.card.id,gold:use})
      o.gold=[...use];o.gold[+arg]+=op==='less'?-1:1
      return show(o.panel)
    }
    case 'finish':case 'pass':return send({type:op})
  }
})
