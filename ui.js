import {permits} from './model.js'
const equal=(a,b)=>a&&b&&a.matchId===b.matchId&&a.me.id===b.me.id&&a.me.seat===b.me.seat
const lost=err=>['TIMEOUT','NETWORK','NO_RECEIPT'].includes(err.code)
export function session(sdk,paint,warn){
  let latest,online=true,busy=false,pending,blocked=false
  function status(){
    const control=latest&&permits(latest)&&!busy&&!blocked&&!pending&&online
    return {v:latest,busy,online,waiting:!!pending,control,
      mine:control&&latest.me.seat===latest.data.turn&&!latest.data.votes.length}
  }
  function render(){paint(status())}
  function accept(v){
    if(!v||equal(v,latest)&&v.window<latest.window)return
    if(!equal(v,latest)||v.status!=='active'||pending&&pending.window!==v.window)pending=null
    latest=v
    blocked=false
    render()
  }
  async function refresh(){
    const old=latest
    try{
      const v=await sdk.refresh()
      if(old===latest||equal(v,latest)&&v.window>latest.window)accept(v)
    }catch{warn('同步失败，请稍后重试')}
  }
  async function act(action,retry=false){
    if(!latest||!online||busy)return
    if(action){
      if(!status().control||!status().mine&&action.type!=='vote')return
      pending={action,window:latest.window,id:crypto.randomUUID()}
    }
    const item=pending
    if(!item)return refresh()
    busy=true
    render()
    try{
      let receipt
      if(!action){
        try{receipt=await sdk.receipt(item.id)}
        catch(e){
          if(e.code!=='NO_RECEIPT'||!retry)throw e
          await refresh()
          if(!online||pending!==item||blocked||!permits(latest))return
        }
      }
      if(!receipt){
        try{receipt=await sdk.act(item.action,item.window,item.id)}
        catch(e){
          if(!lost(e))throw e
          receipt=await sdk.receipt(item.id)
        }
      }
      if(pending===item&&receipt?.commandId===item.id){
        blocked=true
        pending=null
      }
    }catch(e){
      if(pending===item&&!lost(e)){
        pending=null
        blocked=['STALE_WINDOW','CONTROL_LOST'].includes(e.code)
        warn(({STALE_WINDOW:'牌桌已更新，请重新选择',CONTROL_LOST:'控制权已切换，此页停止操作'})[e.code]??e.message)
      }
    }finally{
      await refresh()
      busy=false
      render()
      if(pending===item)warn('尚未收到回执，请查询原操作')
    }
  }
  function change(connected){
    online=connected
    if(!online)blocked=true
    render()
    if(online)act()
  }
  return {accept,act,refresh,change,status}
}
