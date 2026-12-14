import {card,deck,my} from './board.js'
import {titles} from './model.js'

// Drags change a draft or open a confirmation. They never send a game command.
export function tabletop(root,options){
  let held,ignoreClick=false
  const selector='.token:not(.c5),.market .deck,.market .painting,.self .balance,.minus:not(.give)'
  function stop(){
    const g=held
    if(!g)return
    held=null
    if(g.ghost){
      ignoreClick=true
      g.ghost.remove()
      g.hint.remove()
      for(const zone of g.zones)zone.classList.remove('landing','aim')
      document.body.classList.remove('carrying')
    }
    if(g.source.hasPointerCapture(g.pointer))g.source.releasePointerCapture(g.pointer)
  }
  function start(e){
    ignoreClick=false
    if(held){stop();return}
    const s=options.state()
    if(e.button!==0||!e.isPrimary||!s?.mine||document.querySelector('dialog[open]'))return
    const source=e.target.closest(selector)
    if(!source||!root.contains(source)||source.disabled)return
    const key=source.dataset.op||'balance:'+source.dataset.bal
    const [kind,arg]=key.split(':')
    const money=['token','remove','balance'].includes(kind)
    const back=kind==='balance'||kind==='remove'
    if(kind==='balance'&&my(s.v).wallet[+arg]===0)return
    if(kind==='card'&&e.pointerType==='touch'&&!e.target.closest('.bonus'))return
    const original=money?root.querySelector('.token.c'+arg+' .piece'):source
    const destinations=back?'.bank':money?'.self,.toolbar':kind==='deck'?'.hand,.toolbar':'.self,.hand,.toolbar'
    const zones=[...root.querySelectorAll(destinations)]
    held={source,key,kind,index:+arg,original,back,money,zones,x:e.clientX,y:e.clientY,pointer:e.pointerId}
  }
  function lift(g){
    g.source.setPointerCapture(g.pointer)
    const rect=g.original.getBoundingClientRect()
    const ghost=g.original.cloneNode(true)
    g.ghost=ghost
    ghost.removeAttribute('data-card')
    ghost.removeAttribute('data-op')
    ghost.setAttribute('aria-hidden','true')
    ghost.inert=true
    ghost.classList.add('moving')
    if(g.money)ghost.classList.add('c'+g.index)
    ghost.style.width=rect.width+'px'
    ghost.style.height=rect.height+'px'
    g.hint=document.createElement('div')
    g.hint.className='drop-hint'
    g.hint.setAttribute('aria-hidden','true')
    for(const item of g.zones)item.classList.add('landing')
    document.body.classList.add('carrying')
    document.body.append(ghost,g.hint)
  }
  function track(e){
    const g=held
    if(!g||e.pointerId!==g.pointer)return
    if(!g.ghost){
      if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<8)return
      lift(g)
    }
    const x=e.clientX,y=e.clientY
    const hit=document.elementFromPoint(x,y)
    g.over=g.zones.find(item=>item.contains(hit))
    for(const item of g.zones)item.classList.toggle('aim',item===g.over)
    g.ghost.style.left=x+'px'
    g.ghost.style.top=y+'px'
    g.hint.style.left=Math.max(88,Math.min(innerWidth-88,x))+'px'
    g.hint.style.top=(y<95?y+58:y-75)+'px'
    g.hint.classList.toggle('ready-drop',!!g.over)
    const action=g.back?(g.kind==='balance'?'退回':'撤销'):'选取'
    const hold=g.kind==='deck'||g.over?.matches('.hand')
    g.hint.textContent=g.over?(g.money?'松开'+action+' 1 枚'+titles[g.index]:
      g.kind==='deck'?'松开查看暗抽':hold?'松开查看预留':'松开查看账单'):
      g.back?'拖回筹码池':g.money?'拖到自己或下方操作栏':'拖到预留区或操作栏'
  }
  function finish(e){
    const g=held
    if(!g||e.pointerId!==g.pointer)return
    if(!g.ghost){stop();return}
    track(e)
    const zone=g.over
    stop()
    if(!zone||!options.state()?.mine||!g.source.isConnected)return
    if(g.money)options.change(g.index,g.back?-1:1)
    else options.inspect(g.key,zone.matches('.hand'))
  }
  window.addEventListener('pointerdown',start,true)
  window.addEventListener('pointermove',track)
  window.addEventListener('pointerup',finish)
  window.addEventListener('pointercancel',stop)
  window.addEventListener('lostpointercapture',e=>{if(held&&e.target===held.source&&e.pointerId===held.pointer)stop()})
  window.addEventListener('blur',stop)
  window.addEventListener('resize',stop)
  document.addEventListener('visibilitychange',stop)
  window.addEventListener('click',e=>{
    if(ignoreClick&&e.detail!==0){ignoreClick=false;e.preventDefault();e.stopImmediatePropagation()}
  },true)
  return {stop,active:()=>!!held?.ghost}
}

// Only a newly received private hand may supply the face of this card.
export function reveal(prev,v,from,to){
  const c=v.data.hand.at(-1)
  if(!c||prev.me.id!==v.me.id||prev.me.seat!==v.me.seat||v.data.turn===null||
    v.me.seat!==v.data.events[0].seat||v.data.hand.length!==prev.data.hand.length+1||
    !to?.width||matchMedia('(prefers-reduced-motion: reduce)').matches)return false
  const node=document.createElement('div')
  node.className='reveal'
  node.setAttribute('aria-hidden','true')
  node.inert=true
  node.innerHTML=deck(c.pack,prev.data.left[c.pack],true)+card(c,my(v),true)
  node.querySelector('.painting').removeAttribute('data-card')
  document.body.append(node)
  const frame=(box,scale,opacity,offset)=>({
    offset,opacity,transform:'translate3d('+(box.left+box.width/2-innerWidth/2)+'px,'+
      (box.top+box.height/2-innerHeight/2)+'px,0) scale('+scale+')'
  })
  const center={left:innerWidth/2,top:innerHeight*.45,width:0,height:0}
  const timing={duration:1210,easing:'ease-in-out',fill:'both'}
  const face=(offset,angle,visibility='visible')=>({offset,visibility,transform:'perspective(950px) rotateY('+angle+'deg)'})
  node.querySelector('.deck').animate([
    face(0,0),face(.23,90),face(.231,90,'hidden'),face(1,90,'hidden')
  ],timing)
  node.querySelector('.painting').animate([
    face(0,-90,'hidden'),face(.229,-90,'hidden'),face(.23,-90),face(.43,0),face(1,0)
  ],timing)
  node.animate([
    frame(from?.width?from:center,.57,.8,0),frame(center,1,1,.23),
    frame(center,1,1,.76),frame(to,.29,0,1)
  ],timing).finished.then(()=>node.remove(),()=>node.remove())
  return true
}
