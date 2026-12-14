import host from '/config.js'
import {connect} from './sdk/client.js'
import {mount} from './ui.js'
// On HTTP LAN origins the randomUUID convenience API can be unavailable.
if(!crypto.randomUUID)Object.defineProperty(crypto,'randomUUID',{value(){
 const b=crypto.getRandomValues(new Uint8Array(16))
 b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128
 return [...b].map((v,i)=>([4,6,8,10].includes(i)?'-':'')+v.toString(16).padStart(2,'0')).join('')
}})
let latest,pending,online=true,retry
const ui=mount(submit,()=>sdk.back())
function render(){if(latest)ui.draw(latest,!!pending,online)}
function accept(v){
 if(latest?.matchId===v.matchId&&v.window<latest.window)return
 if(pending&&(pending.match!==v.matchId||v.window>pending.window||!v.canAct)){
   clearTimeout(retry);pending=null
 }
 latest=v;render()
}
const sdk=connect({host,onView:accept,onStatus(ok){online=ok;render()}})
sdk.connected.catch(err=>ui.error(err.message))
function submit(action){
 if(pending||!online||!latest?.canAct||latest.status!=='active'||(latest.me.seat!==latest.data.turn&&!['loan','redeem'].includes(action.type)))return
 pending={id:crypto.randomUUID(),action,window:latest.window,match:latest.matchId}
 render();send(pending)
}
async function send(cmd,query=false){
 if(pending!==cmd)return
 try{
  if(query)await sdk.receipt(cmd.id)
  else await sdk.act(cmd.action,cmd.window,cmd.id)
  if(pending===cmd)accept(await sdk.refresh())
  if(pending===cmd)retry=setTimeout(()=>send(cmd,true),900)
 }catch(e){
   if(pending!==cmd)return
   const uncertain=['NO_RECEIPT','TIMEOUT','NETWORK'].includes(e.code)
   if(!uncertain){pending=null;ui.error(e.message);render()}
   try{accept(await sdk.refresh())}catch{}
   if(uncertain&&pending===cmd)retry=setTimeout(()=>send(cmd,e.code!=='NO_RECEIPT'),1000)
 }
}
addEventListener('pagehide',e=>{if(!e.persisted){clearTimeout(retry);sdk.close()}})
