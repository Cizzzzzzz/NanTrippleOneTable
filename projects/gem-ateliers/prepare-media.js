// Encode runtime derivatives. The native-size artwork stays in media/.
import sharp from 'sharp'
import {mkdirSync,readdirSync,copyFileSync,realpathSync,lstatSync} from 'node:fs'
import {join,resolve,sep} from 'node:path'
import {scenes,portraits} from './catalogue.js'
import mapping from './media/mapping.json' with {type:'json'}

export async function prepareMedia(){
  const root='output/resource-input'
  const dirs=['boot','play','detail']
  for(const sub of dirs){
    const path=resolve(root,sub)
    mkdirSync(path,{recursive:true})
    if(realpathSync(path)!==path)throw Error('Unexpected link '+path)
  }
  const source=f=>{
    const path=resolve('media',f)
    if(!path.startsWith(resolve('media')+sep)||realpathSync(path)!==path||!lstatSync(path).isFile())throw Error(f)
    return path
  }
  const outputs=new Set()
  function targetFile(name){
    const p=join(root,name)
    outputs.add(p)
    return p
  }
  const images=[]
  function webp(file,name,size,quality,lossless=false){
    images.push(async()=>{
      const src=source(file),target=targetFile(name+'.webp')
      let img=sharp(src).rotate()
      if(size)img=img.resize(size,size,{fit:'inside',withoutEnlargement:true,kernel:'lanczos3'})
      await img.webp({quality,lossless,effort:5,smartSubsample:true}).toFile(target)
    })
  }
  webp('wood.jpg','boot/wood',1600,84)
  const pieces=[...mapping.gems,...mapping.decks.map(c=>'cardBack_'+c+'5.png'),...mapping.chips.map(c=>'chip'+c+'.png'),...'014567'.split('').map(n=>n+'.png')]
  for(const f of new Set(pieces)){
    const key=f.split('.')[0].toLowerCase()
    webp('pieces/'+f,(f.startsWith('cardBack_')?'play/':'boot/')+key,['0','1'].includes(key)?420:192,93,!['0','1'].includes(key))
  }
  const ids=new Set([...scenes.flat(),...portraits].map(([id])=>id))
  for(const id of [...Object.values(mapping.cards),...Object.values(mapping.paintings),...Object.values(mapping.avatars)])ids.add(id)
  for(const id of ids){
    if(!Number.isSafeInteger(id))throw Error('invalid image id')
    const made=id>=910001&&id<=930012
    const file=made?'paintings/'+id+'.png':'gallery/'+id+'.jpg'
    // Retain the full field of view, including the originals' non-standard ratios.
    webp(file,'play/'+id,made?576:850,88)
    if(made)webp(file,'detail/'+id,1152,89)
    else copyFileSync(source(file),targetFile('detail/'+id+'.jpg'))
  }
  for(const id of new Set(Object.values(mapping.avatars)))webp('gallery/'+id+'.jpg','play/avatar-'+id,256,89)
  for(const n of ['cardSlide3','cardPlace2','chipsCollide1','chipsCollide2','cardSlide1'])copyFileSync(source('sounds/'+n+'.ogg'),targetFile('play/'+n.toLowerCase()+'.ogg'))
  const queue=images.slice()
  await Promise.all([0,1,2].map(async()=>{while(queue.length)await queue.shift()()}))
  for(const rel of readdirSync(root,{recursive:true})){
    if(!dirs.includes(rel)&&!outputs.has(join(root,rel)))throw Error('Unexpected generated media '+rel+' in '+root)
  }
  return root
}
