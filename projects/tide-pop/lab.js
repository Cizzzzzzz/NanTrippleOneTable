// Only this local preview shell talks to the preview server.
// The embedded game always uses the same SDK MessageChannel.
const frame=document.querySelector('iframe')
let room=new URL(location.href).searchParams.get('room')
let key=sessionStorage.getItem('tide.'+room)||crypto.randomUUID()
let port,ws,latest,done=false,online=false
function connect(){
  ws=new WebSocket('ws://'+location.host+'/local')
  ws.onopen=()=>ws.send(JSON.stringify({key,room}))
  ws.onmessage=({data})=>{
    const msg=JSON.parse(data)
    if(msg.type==='view'){
      // Invited tabs already have a room ID in the URL on their first view.
      if(!latest||room!==msg.view.roomId){
        room=msg.view.roomId
        history.replaceState(null,'','/?room='+room)
        sessionStorage.setItem('tide.'+room,key)
      }
      latest=msg
      if(!online)port?.postMessage({type:'status',online:true})
      online=true
    }
    port?.postMessage(msg)
    if(msg.type==='reply'&&msg.result?.stay===false){
      done=true
      location.replace('/')
    }
  }
  ws.onclose=()=>{
    online=false
    port?.postMessage({type:'status',online:false})
    if(!done)setTimeout(connect,800)
  }
}
addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='nan.ready')return
  const channel=new MessageChannel()
  port?.close()
  port=channel.port1
  port.onmessage=({data})=>{
    if(ws.readyState===1)ws.send(JSON.stringify(data))
    else port.postMessage({type:'reply',id:data.id,error:{code:'NETWORK',message:'本机连接中断'}})
  }
  e.source.postMessage({type:'nan.connect',sdk:1},location.origin,[channel.port2])
  if(latest)port.postMessage(latest)
  frame.focus()
})
addEventListener('pagehide',()=>{done=true;ws.close()})
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
connect()
