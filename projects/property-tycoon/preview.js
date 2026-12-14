import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {route,resourceView,sendResource} from './sdk/resource-pack.mjs'
import {createRoom} from './room.js'
const pkg=JSON.parse(readFileSync('dist/release.json','utf8'))
const port=Number(process.env.PORT || JSON.parse(readFileSync('preview.json','utf8')).port)
const origin='http://127.0.0.1:'+port
const room=createRoom(pkg.manifest)
const media=resourceView(pkg.manifest.id,pkg.resources)
function pagesFor(build){return {
  ...build.files,'':readFileSync('local.html','utf8'),
  'lab.js':readFileSync('lab.js','utf8'),'local.css':readFileSync('local.css','utf8'),
  'index.html':media.html(build.files['index.html']),
  'game.css':media.expand(build.files['game.css']),
  'config.js':media.module+'export const localTable=true; export default '+JSON.stringify(origin)
}}
let pages=pagesFor(pkg)
createServer(async(req,res)=>{
  if(req.headers.host!=='127.0.0.1:'+port) return res.writeHead(403).end()
  const resource=route.exec(req.url)
  if(resource&&resource[1]===pkg.manifest.id)
    return sendResource(req,res,'dist/resources',resource[2],media.keys.get(resource[2]))
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'")
  if(req.url==='/favicon.ico')return res.writeHead(204).end()
  if(req.url==='/step'&&req.method==='POST'&&req.headers.origin===origin){
    res.setHeader('Content-Type','application/json; charset=utf-8')
    try{
      let data=''
      req.setEncoding('utf8')
      for await(const chunk of req){
        data+=chunk
        if(data.length>32768) throw Error('size')
      }
      return res.end(JSON.stringify(room(JSON.parse(data))))
    }catch{return res.writeHead(400).end(JSON.stringify({error:{code:'INVALID',message:'输入格式有误'}}))}
  }
  const path=req.url.slice(1)
  if(path===''||path==='index.html'){
    try{const update=JSON.parse(readFileSync('dist/release.json','utf8'));if(update.worker===pkg.worker&&JSON.stringify(update.resources)===JSON.stringify(pkg.resources))pages=pagesFor(update)}catch{ /* Retain the last complete build during an in-progress write. */ }
  }
  if(!Object.hasOwn(pages,path)||req.method!=='GET')return res.writeHead(404).end()
  const type=path.endsWith('.js')?'text/javascript':path.endsWith('.css')?'text/css':'text/html'
  res.writeHead(200,{'Content-Type':type+';charset=utf-8'}).end(pages[path])
}).listen(port,'127.0.0.1',()=>console.log('街区置业',origin))
