const frame=document.querySelector('iframe'), dialog=document.querySelector('dialog')
const tab=crypto.randomUUID()
let auth={},port,live,ticket=0,ready=false,solo=false,passing=false,prevView=null
function say(type,data){port?.postMessage({type,...data})}
async function send(method,data={}) {
  const res=await fetch('/step',{method:'POST',body:JSON.stringify({...auth,...data,method,tab}),signal:AbortSignal.timeout(8000)})
  const value=await res.json()
  if(value.error)throw Object.assign(Error(value.error.message),value.error)
  return value
}
function show(html) {
  dialog.innerHTML=html
  if(!dialog.open)dialog.showModal()
}
function button(label,fn,primary=false) {
  const el=document.createElement('button')
  el.textContent=label
  if(primary)el.className='primary'
  el.onclick=()=>Promise.resolve().then(()=>fn(el)).catch(e=>alert(e.message))
  dialog.lastElementChild.append(el)
}
function create(n,solo,quick=false,bots=false){return send('new',{n,solo,quick,bots}).then(openRoom)}
function menu(){
  dialog.insertAdjacentHTML('beforeend','<hr><h2>开一张新桌</h2><select aria-label="人数">'+Array.from({length:9},(_,i)=>'<option '+(i===2?'selected':'')+' value="'+(i+2)+'">'+(i+2)+' 人</option>').join('')+'</select><nav></nav>')
  const size=()=>Number(dialog.querySelector('select').value)
  button('电脑陪玩',()=>create(size(),false,false,true),true)
  button('同机轮流',()=>create(size(),true))
  button('多窗口房间',()=>create(size(),false))
  dialog.insertAdjacentHTML('beforeend','<small>开新桌后可选基础或扩展模式，原对局保留在本机服务中。</small>')
}
async function room(){
  const info=await send('info')
  show('<h2>本机房间</h2><small>'+ (info.bots?'电脑陪玩 · 你坐在 1 号位':info.solo?'同机轮流 · 选择座位切换私密视角':'多窗口 · 邀请仅限同一台电脑，每席一次')+'</small><nav></nav>')
  if(info.solo && info.owner)for(const p of info.players){
    button(p.name+(p.seat===info.seat?' · 我':''),async()=>{
      await send('switch',{seat:p.seat});dialog.close();prevView=null;await refresh()
    },p.seat===info.seat)
  }
  const link=(label,key,isWatch=false)=>{
    const url=location.origin+'/#'+(isWatch?'watch':'join')+'/'+auth.room+'/'+key
    button(label,async el=>{
      try {await navigator.clipboard.writeText(url);el.textContent='已复制'}catch{prompt('复制到新窗口',url)}
    })
  }
  for(const [key,s] of info.invites)link('复制 '+s+' 号邀请',key)
  link('复制旁观链接',info.watch,true)
  dialog.insertAdjacentHTML('beforeend','<nav></nav>')
  button('回到牌桌',()=>dialog.close(),true)
  if(info.seat)button('在本页接管',async()=>{await send('claim');await refresh();dialog.close()})
  menu()
}
async function refresh(){
  const n=++ticket
  const view=await send('view')
  if(n===ticket){
    if(solo && prevView?.canAct && view.canAct && view.me.seat===prevView.me.seat &&
      view.window>prevView.window && view.data.turn!==prevView.data.turn){
      const dest=view.data.turn
      if(dest!==view.me.seat)handoff(view,dest)
    }
    prevView=view
    say('status',{online:true});say('view',{view})
  }
  return view
}
function handoff(view,seat){
  passing=true
  frame.style.visibility='hidden'
  show('<h2>轮换座位</h2><p></p><nav></nav>')
  dialog.querySelector('p').textContent='手牌已收起，请把设备交给 '+view.players.find(p=>p.seat===seat).name+'。'
  const resume=async next=>{
    if(next)await send('switch',{seat})
    prevView=null
    await refresh()
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    passing=false
    dialog.close()
    frame.style.visibility=''
  }
  button('我已就座',()=>resume(true),true)
  button('留在原位',()=>resume(false))
}
function error(e){
  if(e.code==='GONE' || !ready){
    ready=false
    live?.close()
    show('<h2>本机牌桌</h2><p></p><nav></nav>')
    dialog.querySelector('p').textContent=e.message
    button('重新试玩',()=>create(4,false,true,true),true)
    menu()
  }else say('status',{online:false})
}
async function openRoom(data) {
  live?.close()
  auth=data
  const status=await send('claim')
  solo=status.owner && status.solo
  prevView=null;passing=false;frame.style.visibility=''
  sessionStorage.setItem('color-table-'+auth.room,JSON.stringify(auth))
  history.replaceState({},'', '/#table/'+auth.room)
  dialog.close()
  ready=true
  port?.close();port=null
  frame.src='/index.html?instance='+crypto.randomUUID()
  live=new EventSource('/events?room='+auth.room)
  live.onmessage=()=>refresh().catch(error)
  live.onerror=()=>say('status',{online:false})
}
addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='nan.ready'||port)return
  const ch=new MessageChannel()
  const local=port=ch.port1
  local.onmessage=async({data:{method,id,body}})=>{
    try{
      let result
      if(method==='back'){await room();result={ok:true}}
      else if(method==='view')result=await refresh()
      else if(method==='act'||method==='receipt')result=await send(method,body)
      else throw Error('本机未开启此功能')
      local.postMessage({id,type:'reply',result})
    }catch(e){local.postMessage({id,type:'reply',error:{code:e.code??'NETWORK',message:e.message}})}
  }
  e.source.postMessage({type:'nan.connect',sdk:1},location.origin,[ch.port2])
  refresh().catch(error)
})
dialog.addEventListener('cancel',e=>{if(!ready||passing)e.preventDefault()})
async function boot(){
  const [mode,room,key]=location.hash.slice(1).split('/')
  if(mode==='watch')return openRoom({room,key})
  if(mode==='join'){
    show('<h2>加入本机牌桌</h2><input placeholder="输入昵称" maxlength="12"><nav></nav>')
    button('入座',async()=>openRoom(await send('join',{room,ticket:key,name:dialog.querySelector('input').value})),true)
    return
  }
  const saved=sessionStorage.getItem('color-table-'+room)
  if(mode==='table' && saved)return openRoom(JSON.parse(saved))
  return create(4,false,true,true)
}
boot().catch(error)
