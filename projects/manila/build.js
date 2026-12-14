import './release.js'
import {resourceView} from './sdk/resource-pack.mjs'
import {readFileSync,writeFileSync,realpathSync,mkdirSync} from 'node:fs'
import {relative,isAbsolute} from 'node:path'
import {build} from 'esbuild'
import {help} from './guide.js'
import {instructions} from './play-guide.js'
const read=file=>readFileSync(file,'utf8')
const manifest=JSON.parse(read('game.json'))
if(manifest.version!==JSON.parse(read('package.json')).version)throw Error('请同步工程版本和游戏清单')
const lab=await build({entryPoints:['lab.js'],format:'esm',bundle:true,write:false,metafile:true,external:['./lan.js'],minify:true})
for(const name of Object.keys(lab.metafile.inputs)){
 const path=relative(realpathSync('.'),realpathSync(name))
 if(path.startsWith('..')||isAbsolute(path))throw Error('跨工程依赖 '+name)
}
mkdirSync('dist',{recursive:true})
const {resources}=JSON.parse(read('dist/release.json'))
const html=resourceView(manifest.id,resources).expand(read('home.html'))
writeFileSync('dist/room.json',JSON.stringify({manifest,resources,files:{'home.html':html,'home.css':read('home.css'),'lab.js':lab.outputFiles[0].text}}))
writeFileSync('规则速查.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>马尼拉 · 2005 年版规则速查</title><link rel="stylesheet" href="home.css"><main class="panel" style="max-width:760px;margin:3vh auto">'+help.replaceAll('<details>','<details open>')+'</main></html>')
writeFileSync('千帆港玩法.html','<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>千帆港 · 本地试玩</title><link rel="stylesheet" href="home.css"><main class="panel" style="max-width:760px;margin:3vh auto">'+instructions.replaceAll('<details>','<details open>')+'</main></html>')
console.log('已构建局域网房间 dist/room.json')
