import {createServer} from 'node:http'
import {readFileSync,realpathSync,existsSync} from 'node:fs'
import {randomUUID,createHash} from 'node:crypto'
import {route,resourceView,sendResource,immutable} from './sdk/resource-pack.mjs'
import {createReadStream} from 'node:fs'
import {pipeline} from 'node:stream/promises'
import {resolve,sep} from 'node:path'
import {localTable} from './host.js'
const read=f=>readFileSync(f,'utf8')
const port=Number(process.env.PORT||JSON.parse(read('preview.json')).port)
const address='127.0.0.1:'+port,origin='http://'+address
const release=JSON.parse(read('dist/release.json'))
const media=resourceView(release.manifest.id,release.resources)
const moduleURL='/map-'+createHash('sha256').update(media.module).digest('hex')+'.js'
const sheets=media.expand(read('gallery.css').replaceAll('/media/wood.jpg','nan-asset:boot/wood.webp').replaceAll('/media/pieces/diamond.svg','nan-asset:boot/diamond.webp'))
const keys=new Map(), rooms=new Map()
function make({count,practice}){
  const match=localTable(release.manifest,count,practice===true)
  const links={}
  for(const s of [...(practice?[1]:match.seats),null]){
    const key=randomUUID()
    links[s??'guest']=key
    keys.set(key,{match,seat:s,practice,links})
  }
  rooms.set(match.id,links)
  if(rooms.size>80){
    const [old,links]=rooms.entries().next().value
    for(const k of Object.values(links))keys.delete(k)
    rooms.delete(old)
  }
  return {key:links[1]}
}
function schedule(match){
  if(match.timer||!match.thinking())return
  match.timer=setTimeout(()=>{
    match.timer=undefined
    try{match.advance();schedule(match)}catch(e){console.error(e.message)}
  },1350)
}
const mime={svg:'image/svg+xml',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}
const server=createServer(async(req,res)=>{
  if(req.headers.host!==address)return res.writeHead(403).end()
  function reply(type,data,status=200){
    res.writeHead(status,{'Content-Type':type,'Cache-Control':type.startsWith('image/')||type.startsWith('audio/')?'private, max-age=600':'no-store',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
      'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"})
    res.end(data)
  }
  const json=x=>reply('application/json;charset=utf-8',JSON.stringify(x))
  try{
    const url=req.url
    if(url==='/step'&&req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json'){
      let text=''
      for await(const part of req){text+=part;if(text.length>16384)throw Error()}
      const {key,tab,method,body}=JSON.parse(text)
      if(method==='new')return json(make(body))
      const session=keys.get(key)
      if(!session)return json({expired:true})
      const {match,seat,practice,links}=session
      const result=match.request(seat,tab,method,body)
      schedule(match)
      if(method==='view'&&body?.known===result.window+'/'+result.canAct+'/'+result.status)return json({unchanged:true})
      return json({result,practice,links:seat===1?links:null})
    }
    if(url==='/favicon.ico')return res.writeHead(204).end()
    if(url==='/')return reply('text/html;charset=utf-8',read('lab.html').replace('<!--catalog-->','<a href="/gallery#table" target="_blank" rel="noopener">图鉴</a>'))
    if(url==='/gallery')return reply('text/html;charset=utf-8',read('gallery.html').replace('<body ',existsSync('media/paintings/910001.png')?'<body data-native="yes" ':'<body '))
    if(url==='/gallery.css')return reply('text/css;charset=utf-8',sheets)
    if(url==='/gallery.mjs')return reply('text/javascript;charset=utf-8',read('dist/gallery.mjs'))
    if(url==='/config.js')return reply('text/javascript','export {resources} from '+JSON.stringify(moduleURL)+';export default '+JSON.stringify(origin))
    if(url===moduleURL){
      res.writeHead(200,{'Cache-Control':immutable,'Content-Type':'text/javascript; charset=utf-8','X-Content-Type-Options':'nosniff'})
      return res.end(media.module)
    }
    const match=route.exec(url)
    if(match&&match[1]===release.manifest.id)return sendResource(req,res,resolve('dist/resources'),match[2],media.keys.get(match[2]))
    if(url==='/lab.js')return reply('text/javascript;charset=utf-8',read('lab.js'))
    if(url==='/lab.css')return reply('text/css;charset=utf-8',read('lab.css'))
    if(url==='/local.css')return reply('text/css;charset=utf-8',read('local.css'))
    if(/^\/media\/(?:paintings\/9[123]00\d\d\.png|gallery\/\d+\.jpg|wood\.jpg|sounds\/[A-Za-z0-9]+\.ogg|pieces\/[A-Za-z0-9_]+\.(?:png|svg))$/.test(url)){
      const file=resolve(url.slice(1))
      if(realpathSync(file)!==file||!file.startsWith(realpathSync('media')+sep))throw Error()
      // Explicit native-size gallery links only. The lightweight package omits the masters.
      res.writeHead(200,{'Content-Type':mime[url.split('.').at(-1)],'Cache-Control':'private, max-age=600','X-Content-Type-Options':'nosniff'})
      return pipeline(createReadStream(file),res).catch(()=>res.destroy())
    }
    if(['/index.html','/client.js','/game.css'].includes(url)){
      const name=url.slice(1)
      let file=release.files[name]
      if(name==='index.html')file=media.html(file)
      if(name==='game.css')file=media.expand(file)
      return reply(({html:'text/html',js:'text/javascript',css:'text/css'})[name.split('.')[1]]+';charset=utf-8',file)
    }
    res.writeHead(404).end()
  }catch{res.writeHead(400).end()}
})
server.listen(port,'127.0.0.1',()=>console.log('宝石牌桌 · 本机',origin))
