// Orthographic model renders. Three.js is only used at production time.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync} from 'node:fs'
const bundle=await build({entryPoints:['scripts/studio.js'],bundle:true,write:false})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
try {
 const page=await browser.newPage()
 page.on('console',m=>console.log(m.text()))
 page.on('pageerror', e=>console.log(e))
 await page.route('**/*',async route=>{
   const p=new URL(route.request().url()).pathname
   if(p==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><html></html>'})
   if(!/^\/([a-z-]+\.glb|Textures\/colormap\.png)$/.test(p))return route.abort()
   await route.fulfill({body:readFileSync('art-sources/models'+p),contentType:p.endsWith('png')?'image/png':'model/gltf-binary'})
 })
 await page.goto('http://studio.local/')
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 const images=await page.evaluate(()=>window.renders)
 for(const [id,data] of Object.entries(images)){
   const bytes=Buffer.from(data.split(',')[1],'base64')
   console.log(id,bytes.length)
   writeFileSync('resources/boot/'+id+'.webp',bytes)
 }
} finally {await browser.close()}
