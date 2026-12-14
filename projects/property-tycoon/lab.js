const $=s=>document.querySelector(s)
const frame=$('iframe'), seats=$('#seat'), modal=$('dialog')
const broadcast=new BroadcastChannel('local-property-table-v1')
let port,current,epoch=0,busy=0,offline=false
let mode=sessionStorage.getItem('seat')??'auto'
let seat=mode==='auto'?1:Number(mode)
function updateLocks(){
  seats.disabled=!!busy
  $('#restart').disabled=!!busy||!seat
}
function publish(v){
  if(current?.matchId===v.matchId && current.window>v.window)return
  current=v
  seat=v.me.seat??0
  sessionStorage.setItem('seat',mode)
  seats.replaceChildren(new Option('自动换座','auto'),...v.players.map(p=>new Option(p.name+' · '+p.seat+' 号',p.seat)),new Option('旁观',0))
  seats.value=mode==='auto'?'auto':String(seat)
  updateLocks()
  port?.postMessage({type:'view',view:v})
}
async function invoke(method,body={},channel=port,id=null){
  const ticket=epoch, actor=seat
  if(method==='back'){
    frame.hidden=true
    $('section').hidden=false
    $('nav').hidden=true
    return channel.postMessage({type:'reply',id,result:{ok:true}})
  }
  busy++
  updateLocks()
  try{
    const response=await fetch('/step',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({method,seat:actor,match:current?.matchId,body})})
    let info=await response.json()
    if(method==='restart'&&info.view)mode='auto'
    // Local hot-seat follows the acting seat, including bids and replies.
    if(info.view&&mode==='auto'){
      const d=info.view.data
      const target=d.actor
      if(info.view.me.seat!==target){
        const r=await fetch('/step',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({method:'view',seat:target})})
        info.view=(await r.json()).view
      }
    }
    if(ticket!==epoch||channel!==port)return
    if(offline){offline=false;port.postMessage({type:'status',online:true})}
    if(info.view){
      if(method==='restart')epoch++
      publish(info.view)
      if(['act','restart'].includes(method))broadcast.postMessage(info.view.window)
    }
    if(id)channel.postMessage({type:'reply',id,error:info.error,result:info.result??info.view})
    else if(info.error)window.alert(info.error.message)
    if(['STALE_WINDOW','STALE_MATCH'].includes(info.error?.code))void invoke('view')
  }catch{
    if(ticket!==epoch)return
    offline=true
    channel.postMessage({type:'status',online:false})
    if(id)channel.postMessage({type:'reply',id,error:{code:'NETWORK',message:'暂时无法连接本地服务'}})
  }finally{busy--;updateLocks()}
}
seats.onchange=()=>{mode=seats.value;seat=mode==='auto'?1:Number(mode);epoch++;invoke('view')}
$('#restart').onclick=()=>{
  if(!current)return
  $('#size').value=current.players.length
  modal.returnValue=''
  modal.showModal()
}
modal.onclose=()=>{if(modal.returnValue==='restart')invoke('restart',{count:Number($('#size').value)})}
$('#resume').onclick=()=>{frame.hidden=false;$('section').hidden=true;$('nav').hidden=false;invoke('view')}
broadcast.onmessage=()=>{if(port)invoke('view')}
setInterval(()=>{if(offline&&port&&!busy) invoke('view')},2200)
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&port&&!busy)invoke('view')})
addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='nan.ready')return
  const channel=new MessageChannel()
  port?.close()
  epoch++
  port=channel.port1
  port.onmessage=({data:{id,method,body}})=>{
    if(['view','back','act','receipt'].includes(method))invoke(method,body,channel.port1,id)
    else channel.port1.postMessage({type:'reply',id,error:{message:'本地桌面不支持该请求'}})
  }
  e.source.postMessage({type:'nan.connect',sdk:1},location.origin,[channel.port2])
  invoke('view')
})
