import {readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'

const port=Number(process.env.PORT||JSON.parse(readFileSync('preview.json','utf8')).port)
if(!Number.isInteger(port)||port<1||port>65535)throw Error('端口无效')
const address='http://127.0.0.1:'+port+'/'
async function running(){
  const res=await fetch(address,{signal:AbortSignal.timeout(1800),redirect:'error'}).catch(()=>null)
  if(!res)return false
  if(!res.ok||!(await res.text()).includes('<title>宝石牌桌 · 本机</title>'))throw Error('端口已被其他程序使用，请通过 PORT 选择其他端口')
  return true
}
if(!await running()){
  await import('../dist/local.mjs')
  await delay(150)
  if(!await running())throw Error('无法启动本机试玩')
  console.log('关闭此窗口将停止本机服务。')
}
console.log('进入牌桌 '+address)
if(process.platform==='win32'&&!process.argv.includes('--no-browser')){
  const open=spawn('explorer.exe',[address],{windowsHide:true,stdio:'ignore',detached:true})
  open.on('error',()=>console.log('请在浏览器中打开以上地址。'))
  open.unref()
}
