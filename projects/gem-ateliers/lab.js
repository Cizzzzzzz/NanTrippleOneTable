const $=q=>document.querySelector(q)
const frame=$('iframe'),tab=crypto.randomUUID()
let key=location.hash.slice(1),port,marker,online=true,serial=0,applied=0,revision=-1
const origin=location.origin
function room(){
  port?.close();port=null;marker=null
  frame.hidden=true;frame.removeAttribute('src')
  $('main').hidden=false
}
function enter(){
  $('main').hidden=true;frame.hidden=false
  frame.src='/index.html'
}
function offline(){
  online=false
  $('#status').textContent='正在重连本机…'
  port?.postMessage({type:'status',online:false})
}
async function call(method,body={}){
  const n=++serial
  const res=await fetch('/step',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({key,tab,method,body}),signal:AbortSignal.timeout(5000)})
  if(!res.ok)throw Error()
  const data=await res.json()
  if(data.expired){
    room()
    $('#resume').hidden=true
    $('#notice').textContent='本机房间已失效，请重新开桌。'
    $('#status').textContent='本机试玩'
    return null
  }
  if(method==='new')return data.key
  if(data.unchanged)return null
  const v=data.result
  if(!online){online=true;port?.postMessage({type:'status',online:true})}
  if(v.me&&n>=applied&&v.window>=revision){
    applied=n;revision=v.window
    const hash=v.window+'/'+v.canAct+'/'+v.status
    if(port&&marker!==hash){marker=hash;port.postMessage({type:'view',view:v})}
    $('#again').hidden=v.status!=='finished'||v.me.seat!==1
    if(!$('#again').hidden)$('#again').onclick=()=>start(data.practice,v.players.length)
    $('#claim').hidden=!v.me.seat||v.canAct||v.status!=='active'
    $('#status').textContent='本机试玩 · '+(data.practice?'人机练习':'多窗口')+' · '+(v.me.seat?v.me.seat+' 号席':'旁观')
    if(data.links&&!$('#links').childElementCount){
      for(const [seat,k] of Object.entries(data.links)){
        if(key===k)continue
        const a=document.createElement('a')
        a.href='/#'+k;a.rel='noopener';a.target='_blank'
        a.textContent=seat==='guest'?'旁观入口':'打开 '+seat+' 号席'
        $('#links').append(a)
      }
    }
  }
  return v
}
async function start(practice,count=Number($('select').value)){
  const next=await call('new',{practice,count})
  if(!practice)sessionStorage.setItem('setup',next)
  history.replaceState(null,'','/#'+next)
  location.reload()
}
$('#room').onclick=room
$('#resume').onclick=enter
$('#claim').onclick=()=>call('claim').catch(offline)
$('#solo').onclick=()=>start(true)
$('#group').onclick=()=>start(false)
addEventListener('message',e=>{
  if(frame.hidden||e.source!==frame.contentWindow||e.origin!==origin||e.data?.type!=='nan.ready'||e.data.sdk!==1)return
  const channel=new MessageChannel()
  port?.close()
  const current=port=channel.port1
  marker=null
  current.onmessage=async({data:{id,method,body}})=>{
    if(current!==port)return
    const reply=(result,error)=>current.postMessage({type:'reply',id,result,error})
    if(method==='back'){reply({ok:true});setTimeout(room,60);return}
    if(!['view','act','receipt'].includes(method))return reply(null,{code:'INVALID',message:'仅支持局内操作'})
    try{
      const value=await call(method,body)
      reply(value,value?.error)
      if(method==='act')await call('view')
    }catch{offline();reply(null,{code:'NETWORK',message:'本机连接暂时中断'})}
  }
  e.source.postMessage({type:'nan.connect',sdk:1},origin,[channel.port2])
  call('view').catch(offline)
})
async function boot(){
  if(!key){key=await call('new',{count:3,practice:true});history.replaceState(null,'','/#'+key)}
  const v=await call('claim')
  if(!v)return
  if(sessionStorage.getItem('setup')===key){
    sessionStorage.removeItem('setup')
    $('#notice').textContent='多人牌桌已创建。请先打开其他席位入口，再进入首席。'
    $('#resume').textContent='进入 1 号席'
    $('main').hidden=false
  }else enter()
  let polling=false
  setInterval(async()=>{
    if(!port||polling)return
    polling=true
    try{await call('view',{known:online?marker:null})}catch{offline()}finally{polling=false}
  },1200)
}
boot().catch(()=>{offline();setTimeout(()=>location.reload(),4000)})
