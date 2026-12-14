import {drawPair} from './dice.js'
import {make,$} from './ui.js'
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
export const curve='cubic-bezier(.18,.78,.2,1)'
export function animate(el,frames,ms=500,delay=0){
  if(reduce()||!el)return
  return el.animate(frames,{duration:ms,easing:curve,delay})
}
let engine,muted=true
export function audioSwitch(){
  muted=!muted
  if(!muted){unlock();tick(650,.06)}
  return muted
}
export function unlock(){
  if(muted||!window.AudioContext)return
  engine??=new AudioContext()
  if(engine.state==='suspended')engine.resume().catch(()=>{})
}
export function tick(f=480,time=.04,delay=0){
  if(!engine||muted)return
  const t=engine.currentTime+delay
  const osc=engine.createOscillator(),vol=engine.createGain()
  osc.type=f<300?'triangle':'sine'
  osc.frequency.setValueAtTime(f,t)
  osc.frequency.exponentialRampToValueAtTime(f*.69,t+time)
  vol.gain.setValueAtTime(.0001,t)
  vol.gain.exponentialRampToValueAtTime(.14,t+.002)
  vol.gain.exponentialRampToValueAtTime(.0001,t+time)
  osc.connect(vol);vol.connect(engine.destination)
  osc.start(t);osc.stop(t+time+.01)
}
export function showDice(values,roll){
  drawPair($('.dice'),values,roll&&!reduce())
  if(roll)[0,.065,.14,.22,.35,.47].forEach((d,i)=>tick(170+i*21,.05,d))
}
export function fly(el,from,to){
  if(!from||!to||reduce())return
  const p=from.getBoundingClientRect(),q=to.getBoundingClientRect()
  const x=p.x+p.width/2,y=p.y+p.height/2,dx=q.x+q.width/2-x,dy=q.y+q.height/2-y
  el.classList.add('flying')
  el.style.left=x+'px';el.style.top=y+'px'
  document.body.append(el)
  const effect=animate(el,[
    {transform:'translate(-50%,-50%) scale(.75)',opacity:0},
    {transform:'translate(calc(-50% + '+dx*.45+'px), calc(-50% + '+(dy*.45-46)+'px)) scale(1.1)',opacity:1,offset:.53},
    {transform:'translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px)) scale(.67)',opacity:0}
  ],440)
  if(effect)effect.onfinish=()=>el.remove()
  else el.remove()
  tick(860,.14,.13);tick(1080,.19,.25)
}
