// The local host speaks the SDK v1 protocol. It is not included in release.json.
let frame,port,away=false
export function initBridge({get,apply,request,showLobby}){
 addEventListener('message',e=>{
  if(!frame||e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=='nan.ready'||e.data.sdk!==1||port)return
  const ch=new MessageChannel(),channel=port=ch.port1
  channel.onmessage=async ({data:{id,method,body}})=>{
   const respond=(result,error)=>channel.postMessage({type:'reply',id,error,result})
   if(method==='back'){respond({ok:true});setTimeout(()=>{closeTable();away=true;showLobby()},15);return}
   if(!['view','act','receipt'].includes(method))return respond(null,{code:'LOCAL',message:'房间不提供此功能'})
   const match=get()?.view?.matchId
   try{
    const r=await request(method,method==='view'?{rev:-1}:{match,commandId:body.commandId,window:body.window,action:body.action})
    if(match!==get()?.view?.matchId)return
    apply(r)
    respond(method==='view'?get().view:r.receipt)
   }catch(err){respond(null,{code:err.code||'NETWORK',message:err.message})}
  }
  e.source.postMessage({type:'nan.connect',sdk:1},location.origin,[ch.port2])
  channel.postMessage({type:'view',view:get().view})
 })
}
export function status(online){port?.postMessage({type:'status',online})}
export function closeTable(){
 away=false;port?.close();port=null;frame?.remove();frame=null
 document.querySelector('#home').hidden=false
}
export function display(r,enter=false){
 if(!r?.view){closeTable();return false}
 if(enter)away=false
 if(r.me.seat&&!r.controls){closeTable();away=true}
 if(away)return false
 if(!frame){
   document.querySelector('#home').hidden=true
   document.querySelector('#home-dialog').close()
   frame=document.createElement('iframe');frame.src='/index.html';frame.title='千帆港'
   document.body.append(frame)
 }
 port?.postMessage({type:'view',view:r.view})
 return true
}
