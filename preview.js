// Local-only host. The signed game bundle contains neither HTTP nor room management.
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {networkInterfaces} from 'node:os'
import {route,resourceView,sendResource} from './sdk/resource-pack.mjs'
import {Tables} from './rooms.js'
import QR from 'qrcode'

const pkg=JSON.parse(readFileSync('dist/room.json','utf8'))
const port=Number(process.env.PORT||JSON.parse(readFileSync('preview.json','utf8')).port)
const local=process.env.LOCAL_ONLY==='1'
const privateIp=ip=>/^(127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(ip)
const lan=local?[]:Object.values(networkInterfaces()).flat().filter(i=>i.family==='IPv4'&&!i.internal&&privateIp(i.address)).map(i=>i.address)
const origins=['127.0.0.1','localhost',...lan].map(h=>'http://'+h+':'+port)
const media=resourceView(pkg.manifest.id,pkg.resources)
const game=JSON.parse(readFileSync('dist/release.json','utf8'))
const pages={
 ...game.files,
 'index.html':media.html(game.files['index.html']),
 'game.css':media.expand(game.files['game.css']),
 'config.js':media.module+'export default location.origin',
 ...pkg.files,
 'lan.js':'export default '+JSON.stringify(lan.map(ip=>'http://'+ip+':'+port))
}
const tables=new Tables(pkg.manifest)
setInterval(()=>tables.cleanup(),3600000).unref()
const server=createServer(async(req,res)=>{
 const origin='http://'+req.headers.host, url=req.url
 if(!origins.includes(origin)||!privateIp(req.socket.remoteAddress))return res.writeHead(403).end()
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; media-src 'self'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'")
 if(url==='/room'&&req.method==='POST'){
  if(req.headers.origin!==origin||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
  res.setHeader('Content-Type','application/json;charset=utf-8')
  try{
    let text=''
    req.setEncoding('utf8')
    for await(const chunk of req){text+=chunk;if(text.length>4096)throw Error()}
    const input=JSON.parse(text)
    if(!input||typeof input.op!=='string')throw Error()
    return res.end(JSON.stringify(tables.handle(input)))
  }catch(e){
    return res.end(JSON.stringify({error:e.rejected?{code:e.code,message:e.message}:{code:'INVALID',message:'请求无效'}}))
  }
 }
 if(!['GET','HEAD'].includes(req.method))return res.writeHead(405).end()
 if(url==='/favicon.ico')return res.writeHead(204).end()
 const resource=route.exec(url)
 if(resource&&resource[1]===pkg.manifest.id)return sendResource(req,res,'dist/resources',resource[2],media.keys.get(resource[2]))
 const qr=/^\/qr\/([A-Z2-9]{6})$/.exec(url)
 if(qr){
  if(!tables.rooms.has(qr[1]))return res.writeHead(404).end()
  const base=lan.length&&origins.indexOf(origin)<2?'http://'+lan[0]+':'+port:origin
  return res.writeHead(200,{'Content-Type':'image/png'}).end(await QR.toBuffer(base+'/#'+qr[1],{margin:2,width:280}))
 }
 const file=url==='/'?'home.html':url.slice(1)
 if(!Object.hasOwn(pages,file))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':({js:'text/javascript',html:'text/html',css:'text/css'})[file.split('.').pop()]+';charset=utf-8'})
 res.end(pages[file])
})
server.listen(port,local?'127.0.0.1':'0.0.0.0',()=>console.log('千帆港 · 局域网',origins))
