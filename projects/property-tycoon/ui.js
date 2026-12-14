import {connect} from './sdk/client.js'
import host from '/config.js'
import {checkRoster} from './identity.js'
export const $=s=>document.querySelector(s)
export const make=(tag,cls='',text='')=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text!==undefined)el.textContent=text
  return el
}
export function button(text,fn,cls=''){
  const el=make('button',cls,text)
  el.type='button'
  el.onclick=fn
  return el
}
let timer
export function toast(message){
  const node=$('dialog')?.open?$('#tip'):$('output')
  if(timer){$('output').hidden=true;$('#tip').hidden=true}
  node.textContent=message
  node.hidden=false
  clearTimeout(timer)
  timer=setTimeout(()=>{node.hidden=true},2800)
}
export function bridge(render,locks){
  let v, online=true, busy=false, unresolved=null, invalid=''
  const active=()=>!!(online&&!invalid&&v?.me.seat!=null&&v?.canAct&&v.status==='active'&&!busy&&!unresolved)
  const update=view=>{
    if(v && v.matchId===view.matchId && view.window<v.window)return
    invalid=checkRoster(view)
    if(invalid){locks();toast(invalid);return}
    const last=v
    v=view
    render(v,last)
    locks()
  }
  async function reconcile(){
    const pending=unresolved
    if(!pending || busy || !online || invalid)return
    if(v.matchId!==pending.match || v.me.id!==pending.player || v.me.seat!==pending.seat){
      unresolved=null
      locks()
      return
    }
    busy=true
    try{
      await sdk.receipt(pending.id)
      unresolved=null
    }catch(err){
      if(err.code==='NO_RECEIPT'){
        if(pending.window!==v.window||pending.match!==v.matchId||pending.seat!==v.me.seat||
          pending.player!==v.me.id||invalid||!online||v.status!=='active'||!v.canAct)unresolved=null
        else{
          try{await sdk.act(pending.action,pending.window,pending.id);unresolved=null}
          catch(retry){if(!['NETWORK','TIMEOUT'].includes(retry.code)){unresolved=null;toast(retry.message)}}
        }
      }
    }finally{
      await sdk.refresh().then(update).catch(()=>{})
      busy=false
      locks()
      if(unresolved)setTimeout(reconcile,2000)
    }
  }
  const sdk=connect({
    host,onView:update,
    onStatus(value){
      online=value
      locks()
      if(online){sdk.refresh().then(update).catch(()=>{});reconcile()}
    }
  })
  async function send(action){
    if(!active())return false
    const id=crypto.randomUUID()
    const at=v
    busy=true
    locks()
    try{
      await sdk.act(action,at.window,id)
      return true
    }catch(e){
      if(['TIMEOUT','NETWORK'].includes(e.code)){
        unresolved={id,action,match:at.matchId,player:at.me.id,seat:at.me.seat,window:at.window}
        toast('正在核对操作回执')
        setTimeout(reconcile,600)
      }else toast(e.message)
      return false
    }finally{
      await sdk.refresh().then(update).catch(()=>{})
      busy=false
      locks()
    }
  }
  sdk.connected.catch(e=>toast(e.message))
  addEventListener('pagehide',()=>sdk.close(),{once:true})
  return {active,send,back:()=>sdk.back().catch(e=>toast(e.message)),status:()=>invalid?invalid:!online?'已断线，正在重连':unresolved?'正在核对回执':''}
}
