import {surface,box,oval,bevel,spark,stamp,sprite,ink} from './pixels.js'
import {M,T,BW,BH,sand,block,ocean,foliage} from './island.js'
import {W,H} from './gameplay.js'
import {beltDir,ventActive,ventWarning} from './maps.js'

// Sky, horizon, floor pair, shadow, wall pair, accent.
const themes={
  dock:   ['388ac6','63efe8','f4bc73','ffd192','285076','3287b9','70d6ec','fff2b0'],
  space:  ['1c1951','7355bc','3f3774','504788','281953','6953c9','a28aff','78fff9'],
  snow:   ['4f94dc','c5fff7','edfaff','d8effa','3758a0','578ed9','91c7fe','ffffff'],
  grove:  ['56bcaf','bee674','b6df71','c4eb83','295445','218966','5ac27b','fff6ae'],
  lava:   ['6b244d','fc7339','854044','934c46','3b203f','4f3558','916280','ffc346'],
  city:   ['4d3894','dd81bc','5571a4','48618a','16294b','2a4266','546d9f','ff7ada'],
  factory:['477da2','ffca79','a4bac7','bed1d5','263e59','307994','6cbbcd','ffcb33'],
  mine:   ['242444','9c674b','b1805d','c99669','392744','753d6b','ba669e','73ffe9'],
  candy:  ['d677ac','ffe2bd','ffdfd8','ffc8d8','ab377b','e55499','ff8db4','fff8d4'],
  dune:   ['fe9952','ffeea0','ffd476','ffdf90','804030','c35c33','e7954e','ffec96'],
  reef:   ['037eba','104375','229dab','34afbb','12375e','175a99','4188c0','8cf7ee']
}
for(const key in themes)themes[key]=themes[key].map(s=>'#'+s)
function circle(g,x,y,r,a,b){
  oval(g,a,x,y,r);oval(g,b,x,y-1,r-2);oval(g,'#ffffff77',x-r*.3,y-r*.5,Math.max(1,r>>2),Math.max(1,r>>3))
}
export function landscape(canvas,style){
  if(style==='coast'||style==='dock')return ocean(canvas)
  const [sky,horizon,,,dark,mid,lit,accent]=themes[style]
  const w=canvas.width=Math.round(innerWidth/2),h=canvas.height=Math.round(innerHeight/2)
  const g=canvas.getContext('2d'),gradient=g.createLinearGradient(0,0,0,h)
  gradient.addColorStop(0,sky);gradient.addColorStop(.77,horizon);gradient.addColorStop(1,mid)
  box(g,gradient,0,0,w,h)
  const noise=i=>Math.abs(Math.sin(i*13.243+style.length)*58913)%1
  for(let i=0;i<w*h/1050;i++){
    const x=Math.round(noise(i)*w),y=Math.round(noise(i+316)*h)
    if(style==='reef')circle(g,x,y,3+i%6,'#9afcff77','#166aaf99')
    else if(i%11===0)spark(g,x,y,accent)
    else box(g,'#ffffff78',x,y,1+i%2,1)
  }
  if(style==='space'){
    for(const [x,y,r] of [[20,h*.27,35],[w-18,h*.78,54],[w*.29,h*.9,21]]){
      circle(g,x,y,r,dark,lit)
      oval(g,mid,x,y,r+18,6);oval(g,accent,x,y-2,r+18,3)
      oval(g,lit,x,y-8,r-3,12)
    }
    return
  }
  for(let i=0;i<=w/35;i++){
    const x=i*35,height=38+Math.round(noise(i)*h*.56)
    if(style==='city'||style==='factory'){
      box(g,mid,x,h-height,31,height)
      box(g,dark,x+4,h-height-8,23,8)
      box(g,dark,x+18,h-height-24,2,20)
      box(g,accent,x+17,h-height-25,4,4)
      for(let j=8;j<height;j+=12)for(let k=4;k<=24;k+=9)box(g,(j+k)%5===0?dark:accent,x+k,h-height+j,5,6)
    }else if(['snow','lava','dune','mine'].includes(style)){
      const peak=h-height
      for(let j=0;j<height;j+=3){
        const half=Math.floor(j*.41)
        box(g,j<height*.18?accent:mid,x-half,peak+j,half+1,3)
        box(g,j<height*.18?accent:dark,x,peak+j,half,3)
      }
    }else if(style==='candy'){
      box(g,'#fff1cc',x,h-height,6,height)
      circle(g,x,h-height,22,dark,i%2?lit:'#68dfdf')
      for(let j=0;j<5;j++)oval(g,accent,x+12*Math.cos(j*1.257),h-height+12*Math.sin(j*1.257),4)
    }else{
      box(g,dark,x,h-height,9,height)
      for(let k=0;k<3;k++)oval(g,[mid,lit,mid][k],x+4+(k-1)*18,h-height+k*8,23,37)
    }
  }
  for(let i=0;i<w/16+1;i++)oval(g,i%2?mid:lit,i*16,h+3,19,9+Math.round(noise(i)*12))
}
const industrial=['factory','city','space','mine','dock']
function wall(style,kind,id){
  if(style==='coast'||kind==='x'||(kind==='o'&&['grove','dune'].includes(style)))return block(kind,id%4)
  return sprite('wall'+style+kind,g=>{
    const [,,,floor,dark,mid,lit,accent]=themes[style]
    const r=(...args)=>box(g,...args),b=(...args)=>bevel(g,...args)
    b('#29174444',1,6,31,26,4)
    if(kind==='o'){
      // Round breakable cargo, distinct from square permanent blocks.
      if(style==='candy'||style==='snow'){
        circle(g,15,15,14,dark,style==='snow'?'#b9f3ff':'#fe5586')
        for(let i=0;i<6;i++)oval(g,accent,15+8*Math.cos(i*1.047),15+8*Math.sin(i*1.047),3)
        oval(g,'#ffc633',15,15,4)
      }else{
        const body=['reef','lava','factory','dock'].includes(style)?'#f87840':'#ee53a0'
        b(dark,4,1,24,29,5);b(body,6,3,20,25,4)
        r('#fff6b8',9,6,3,18)
        for(const y of [9,20]){r(dark,4,y,24,4);r('#ffd679',5,y,22,2)}
        oval(g,dark,16,6,11,5);oval(g,body,16,5,9,3);r('#ffefa8',12,4,6,2)
        spark(g,17,16)
      }
      return
    }
    b(dark,0,0,32,31,4);b(mid,2,2,28,27,3)
    b(dark,1,1,30,23,3);b(lit,2,1,28,21,3)
    r('#ffffff96',5,2,21,2);r('#ffffff66',3,4,2,11);r('#ffffff3d',5,25,7,3)
    if(industrial.includes(style)){
      b(mid,6,5,20,14,2);b(dark,8,7,16,10)
      if(style==='mine'||style==='space'){
        for(let i=-5;i<=5;i++)r(accent,10+Math.abs(i),12+i,13-2*Math.abs(i),1)
        r('#fff',13,10,4,2)
      }else for(let x=10;x<=20;x+=5)r(accent,x,9,3,6)
      for(const x of [3,27])for(const y of [4,18])r(dark,x,y,2,2)
    }else if(style==='candy'||style==='snow'){
      b(accent,2,1,28,10,3)
      for(const x of [4,11,16,24])b(accent,x,5,4,6+x%6,1)
      if(style==='candy'){oval(g,'#c52260',16,6,4);r('#fff',14,4,2,2)}
    }else if(style==='grove'){
      foliage(g,16,11,2)
    }else{
      r(mid,3,10,26,2);r(mid,13,3,2,7);r(mid,20,11,2,11)
      r(accent,6,13,8,2);r(accent,18,5,7,2)
      r(floor,23,25,3,2)
    }
  })
}
export function terrain(style){
  if(style==='coast')return sand()
  const g=surface(BW,BH)
  const [,,even,odd,dark,mid,lit,accent]=themes[style]
  bevel(g,dark,3,3,BW-6,BH-6,10)
  bevel(g,lit,6,5,BW-12,BH-14,8)
  bevel(g,mid,8,8,BW-16,BH-16,6)
  for(let x=14;x<BW;x+=16)for(const y of [11,BH-12]){
    box(g,dark,x-3,y-2,9,5);box(g,accent,x-2,y-2,6,3)
  }
  for(let y=26;y<BH-18;y+=16)for(const x of [10,BW-11]){
    box(g,dark,x-2,y-3,5,9);box(g,accent,x-2,y-2,3,5)
  }
  box(g,dark,M-3,M-3,W*T+6,H*T+6)
  for(let i=0;i<W*H;i++){
    const x=M+i%W*T,y=M+Math.floor(i/W)*T
    box(g,i%2?even:odd,x,y,T,T)
    if(style==='dock'){
      for(let j=0;j<T;j+=8){
        box(g,'#7a452752',x,y+j,T,1)
        box(g,'#fff1bc77',x,y+j+1,T,1)
        box(g,'#a5562c44',x+2+j%6,y+j+4,12,1)
      }
    }else if(industrial.includes(style)){
      box(g,'#11183e44',x,y,T,1);box(g,'#11183e44',x,y,1,T)
      for(const j of [3,27])box(g,'#ffffff44',x+j,y+j,2,2)
    }else{
      for(let j=0;j<4;j++)box(g,j%2?'#ffffff44':'#49162324',x+3+(i*17+j*13)%25,y+3+(i*7+j*19)%25,2+j,2)
      if(i%11===4)spark(g,x+23,y+10,accent)
    }
  }
  for(const x of [12,BW-13])for(const y of [12,BH-13]){
    if(style==='grove')foliage(g,x,y,0)
    else {circle(g,x,y,11,dark,lit);spark(g,x,y,accent)}
  }
  return g.canvas
}
export function drawWalls(g,base,style,grid){
  g.clearRect(0,0,BW,BH)
  g.drawImage(base,0,0)
  for(let n=0;n<grid.length;n++)if(grid[n]!=='.'){
    g.drawImage(wall(style,grid[n],n),M+(n%W)*T,M+Math.floor(n/W)*T-1)
  }
}
const bolt=['     xx','    xx','   xxx','  xxx',' xxxxxxx','xxxxxxx','   xxx','   xx','  xx',' xx']
const glyphs={A:['   x   ','  xxx  ',' xxxxx ','xxxxxxx',' xxxxx ','  xxx  ','   x   '],B:['xx   xx','xxx xxx',' xxxxx ','  xxx  ',' xxxxx ','xxx xxx','xx   xx']}
function pad(c,frame){
  return sprite('floor'+c+frame,g=>{
    const r=(...args)=>box(g,...args),b=(...args)=>bevel(g,...args)
    if(beltDir[c]){
      g.translate(16,16);g.rotate((beltDir[c]-2)*Math.PI/2);g.translate(-16,-16)
      r(ink,0,1,32,30);r('#53738e',0,3,32,26);r('#2e455d',0,6,32,20)
      for(let x=0;x<32;x+=8){
        r('#abc6c9',x,3,4,2);r('#abc6c9',x,27,4,2)
        r('#172d4c',x+frame,6,2,20)
      }
      for(const offset of [4,17])for(let i=-7;i<=7;i++){
        r('#ec861a',offset+7-Math.abs(i),17+i,5,1)
        r('#ffea62',offset+7-Math.abs(i),15+i,5,1)
      }
    }else if(glyphs[c]){
      const col=c==='A'?'#38f9ff':'#ff77ee'
      oval(g,'#25114a',16,16,15)
      for(let i=0;i<3;i++){
        const rad=13-i*2
        oval(g,[col,'#7854dd','#221555'][i],16,16,rad)
      }
      for(let i=0;i<4;i++){
        const a=i*1.571+frame*.19635
        oval(g,'#fff',16+12*Math.cos(a),16+12*Math.sin(a),2)
      }
      g.save();g.scale(2,2);stamp(g,glyphs[c],{x:col},4,4);g.restore()
      spark(g,15,15)
    }else if(c==='i'){
      b('#247aca',0,0,32,32);b('#54d8ff',1,1,30,29)
      for(let i=0;i<25;i++){r('#b4fdff',3+i,26-i,3,3);if(i<15)r('#fff',2+i,16-i,2,2)}
      r('#efffff',3,2,24,2);spark(g,24,22)
    }else if(c==='b'){
      b('#795125',1,1,30,30,5);b('#ffbd19',2,2,28,26,4);b('#ffed6b',4,4,24,21,4)
      g.scale(2,2);stamp(g,bolt,{x:'#bd4d12'},4,3)
    }else if(c==='m'){
      for(const [x,y,rad] of [[10,11,9],[22,11,8],[16,19,12],[8,22,6],[25,22,5]]){
        oval(g,'#733846',x,y,rad);oval(g,'#ae6445',x,y+1,rad-1)
      }
      for(const [x,y] of [[7,10],[15,19],[21,8]]){oval(g,'#6c3040',x,y,3,2);r('#ffc28d',x-2,y-2,4,1)}
    }else if(c==='f'){
      const light=['#39faff','#ffba19','#ff3b34','#efffff'][frame]
      b(ink,1,1,30,30,5);b('#587ca3',3,3,26,26,5)
      oval(g,ink,16,16,12);oval(g,light,16,16,10);oval(g,ink,16,16,8)
      if(!frame){for(const x of [11,15,19])r(light,x,11,2,10)}
      else {r(light,14,9,4,9);r(light,14,20,4,3)}
    }
  })
}
export function drawPads(g,level,tick,time){
  for(const {c,pos} of level.pads){
    const frame=c==='f'?(ventActive(tick)?3:ventWarning(tick)?1+Math.floor(tick/2)%2:0):
      beltDir[c]||glyphs[c]?Math.floor(time/75)%8:0
    g.drawImage(pad(c,frame),M+pos%W*T,M+Math.floor(pos/W)*T)
  }
}
export function thumbnail(level){
  const g=surface(BW,BH)
  drawWalls(g,terrain(level.style),level.style,level.grid)
  drawPads(g,level,0,0)
  const preview=surface(232,148)
  preview.imageSmoothingEnabled=true
  preview.imageSmoothingQuality='high'
  preview.drawImage(g.canvas,M,M,W*T,H*T,0,0,232,148)
  return preview.canvas
}
