import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import sharp from 'sharp'
import {verifyPack,fileKey} from '../sdk/resource-pack.mjs'
const pkg=JSON.parse(readFileSync('dist/release.json','utf8'))
const pack=pkg.resources
verifyPack(pack,'dist/resources')
const sum=xs=>xs.reduce((n,e)=>n+e.bytes,0)
const groups=Object.fromEntries(['boot','play','detail'].map(k=>{
 const all=pack.entries.filter(e=>e.path.startsWith(k+'/'))
 return [k,{count:all.length,bytes:sum(all)}]
}))
assert.equal(pack.entries.length,170)
assert.ok(groups.boot.bytes<600000&&groups.boot.bytes+groups.play.bytes<5000000)
assert.ok(groups.detail.bytes<11000000)
const compare=async (key,source,height)=>{
 const file=pack.entries.find(e=>e.path===key)
 const image=sharp('dist/resources/'+fileKey(file))
 const meta=await image.metadata()
 assert.equal(meta.height,height)
 const a=await image.removeAlpha().raw().toBuffer()
 const b=await sharp(source).resize({height,kernel:'lanczos3'}).removeAlpha().raw().toBuffer()
 assert.equal(a.length,b.length)
 let e=0
 for(let k=0;k<a.length;k++)e+=(a[k]-b[k])**2
 return 10*Math.log10(255**2*a.length/e)
}
const results=[]
for(const e of pack.entries.filter(e=>/^play\/9\d{5}\.webp$/.test(e.path))){
 const id=e.path.slice(5,11)
 const source='media/paintings/'+id+'.png'
 results.push({id,card:await compare(e.path,source,576),detail:await compare('detail/'+id+'.webp',source,1152)})
}
assert.equal(results.length,38)
const psnr={}
for(const k of ['card','detail']){
 const vals=results.map(r=>r[k])
 psnr[k]={min:Math.min(...vals),mean:vals.reduce((a,b)=>a+b)/vals.length}
}
const wood=await compare('boot/wood.webp','media/wood.jpg',1600)
const report={version:pkg.manifest.version,groups,psnr,wood,results}
console.log({groups,psnr,wood})
assert.ok(psnr.card.min>30&&psnr.detail.min>30)
mkdirSync('output/playwright',{recursive:true})
writeFileSync('output/playwright/quality.json',JSON.stringify(report,null,2))
