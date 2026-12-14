import { surface,box,oval,bevel,spark,sprite } from './pixels.js'
import { W,H } from './gameplay.js'
export const T=32,M=19,BW=W*T+M*2,BH=H*T+M*2
function rng(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function palm(g,x,y,s,flip=1) {
  g.save();g.translate(x,y);g.scale(flip*s,s)
  const r=(...a)=>box(g,...a)
  for(let i=0;i<15;i++){
    const dx=Math.round(13*Math.sin(i*.115)),dy=-i*3
    r('#80504a',dx-4,dy,8,5);r('#c57742',dx-3,dy,5,4);r('#ffbc64',dx-3,dy,2,2)
  }
  g.translate(12,-42)
  for(const [len,h,fall,width,dir,col] of [[31,28,8,6,1,0],[24,29,5,7,-1,0],[38,15,12,8,-1,1],[40,16,8,9,1,1],[30,5,24,7,1,2],[28,7,23,8,-1,2],[15,1,30,7,-1,1]]){
    const shade=['#1da569','#129360','#0d7160'][col]
    const light=['#b6f750','#80e444','#47c852'][col]
    const green=['#66d743','#3fbc45','#22af57'][col]
    for(let i=0;i<len;i++){
      const t=i/len,dy=Math.round(fall*t*t-h*Math.sin(t*Math.PI*.92))
      const w=Math.round(width*Math.sin(t*Math.PI)**.55)
      const bite=(i%9<2&&t>.3)?Math.round(w*.75):0
      r(shade,i*dir,dy-w/2,1,w+3-bite)
      r(green,i*dir,dy-w/2,1,w+1-bite)
      r(light,i*dir,dy-w/2,1,Math.min(w,2))
    }
  }
  for(const [a,b] of [[-5,2],[4,1],[0,6]]){
    oval(g,'#864533',a,b,4);oval(g,'#cf762d',a-1,b-1,3);r('#ffd263',a-2,b-2,2,1)
  }
  g.restore()
}
export function ocean(canvas) {
  const w=canvas.width=Math.round(innerWidth/2),h=canvas.height=Math.round(innerHeight/2)
  const g=canvas.getContext('2d'),rnd=rng(83)
  const sky=Math.round(h*.235),r=(...a)=>box(g,...a),o=(...a)=>oval(g,...a)
  function bands(y,span,stops) {
    const fill=g.createLinearGradient(0,y,0,y+span)
    stops.forEach((c,i)=>fill.addColorStop(i/(stops.length-1),c))
    r(fill,0,y,w,span)
  }
  bands(0,sky,['#51b8ff','#8be1ff','#c8fbff'])
  for(let i=0;i<14;i++){
    const x=Math.round(rnd()*w),y=Math.round(sky*(.32+rnd()*.7)),size=11+Math.floor(rnd()*19)
    for(const [dx,dy,f] of [[-1,0,.47],[-.5,-.2,.73],[0,-.45,1],[.8,-.1,.58],[1.4,.08,.35]]){
      const rad=Math.round(f*size)
      o('#e1f9ff',x+size*dx,y+size*dy,rad,Math.ceil(rad*.7))
      o('#fff',x+size*dx,y+size*dy-3,rad,Math.ceil(rad*.65))
    }
    bevel(g,'#f2feff',x-size*1.8,y,size*3.8,6)
  }
  bands(sky,h-sky,['#26bce8','#29d6e3','#51e6da','#6de8df','#3acfe5'])
  for(let i=0;i<w*h/390;i++){
    const x=rnd()*w,y=sky+rnd()*(h-sky),l=3+rnd()*19
    r(i%3===0?'#0fa9d22e':'#d5ffff49',x,y,l,1+rnd()*2)
    if(i%5===0)r('#eeffff8c',x+l+2,y-1,4,1)
    if(i%19===0)spark(g,Math.round(x),Math.round(y),'#e6ffffc9')
  }
  for(const [x,f] of [[8,1],[w-8,-1]]){
    o('#a7ffff',x,sky+6,62,5);o('#ffeb94',x,sky+3,55,6)
    for(let i=0;i<12;i++)o(i%2?'#5fcf73':'#20b989',x+f*i*4,sky-2,9,4+Math.round(9*rnd()))
    palm(g,x+20*f,sky,.72,f)
    for(const [dx,dy] of [[52,32],[65,40],[81,29]]){
      const a=x+f*dx,b=sky-dy
      r('#217eac',a,b,2,2);r('#217eac',a-3,b-2,3,2);r('#217eac',a+2,b-2,3,2)
    }
  }
  for(const [x,f] of [[-12,1],[w+10,-1]]){
    const s=Math.min(1.65,Math.max(.75,w/480))
    o('#dbfffc',x,h+2,Math.round(116*s),Math.round(32*s))
    o('#ffcf69',x,h+2,Math.round(111*s),Math.round(29*s))
    o('#ffe89e',x,h,Math.round(110*s),Math.round(27*s))
    palm(g,x+20*f,h-19*s,s*1.45,f)
    for(let j=0;j<9;j++)foliage(g,x+Math.round(55*s*rnd())*f,Math.round(h-7-rnd()*15),j)
    shell(g,x+80*f,h-11)
  }
}
export function foliage(g,x,y,i=0){
  const o=(c,a,b,r)=>oval(g,c,x+a,y+b,r)
  for(const [dx,dy,r] of [[-5,3,7],[5,2,7],[-4,-4,6],[4,-4,6],[0,2,6]]){
    o('#106356',dx,dy+1,r)
    o('#159458',dx,dy,r-1)
    o('#50cb39',dx,dy-2,r-2)
    o('#a2ea3b',dx-1,dy-3,r-3)
    box(g,'#ceff63',x+dx-2,y+dy-5,3,1)
  }
  if(i%2===0){
    const color=i%4===0?'#ff4866':'#fffcea'
    for(const [a,b] of [[-2,0],[2,0],[0,2],[0,-2]])o(color,a,b-2,1)
    o('#ffba1e',0,-2,1)
  }
}
function shell(g,x,y) {
  oval(g,'#ed975b',x,y+1,4,3)
  for(let i=-2;i<=2;i++)box(g,i%2?'#ff9c84':'#fff8db',x+2*i,y-3+Math.abs(i),2,6-Math.abs(i))
}
function fence(g,x,y,vertical) {
  g.save();g.translate(x,y)
  if(vertical){g.rotate(Math.PI/2);g.translate(0,-13)}
  bevel(g,'#773f38',0,0,32,13)
  bevel(g,'#d77b37',1,1,30,10)
  box(g,'#fdb748',2,1,28,7);box(g,'#ffdf80',3,1,26,2)
  box(g,'#e88b3e',8,5,11,1);box(g,'#ffcf68',16,6,9,1)
  for(const x of [3,26]){box(g,'#996241',x,5,2,3);box(g,'#e7ecbf',x,5,2,1)}
  g.restore()
}
export function sand(){
  const g=surface(BW,BH),rnd=rng(33)
  const w=W*T,h=H*T
  bevel(g,'#1389ab',4,7,BW-8,BH-8,12)
  bevel(g,'#fff9d0',5,6,BW-10,BH-11,10)
  bevel(g,'#945036',7,7,BW-14,BH-14,6)
  for(let x=M;x<M+w;x+=T)for(const y of [M-13,M+h])fence(g,x,y,false)
  for(let y=M;y<M+h;y+=T)for(const x of [M-13,M+w])fence(g,x,y,true)
  for(let i=0;i<W*H;i++){
    const x=M+(i%W)*T,y=M+Math.floor(i/W)*T
    box(g,i%2?'#ffdf91':'#ffe9a9',x,y,T,T)
    for(let j=0;j<6;j++){
      const a=x+Math.floor(rnd()*26)+2,b=y+Math.floor(rnd()*28)+1
      box(g,'#e8973740',a,b,j%3+1,1);box(g,'#fffcce96',a,b+1,2,1)
    }
    if(i%17===6)shell(g,x+7,y+9)
    if(i%13===2){
      box(g,'#d2c14b',x+25,y+22,2,4);box(g,'#babe4b',x+22,y+24,3,2)
      box(g,'#c2c944',x+27,y+23,2,2)
    }
  }
  box(g,'#d5744045',M,M,w,4);box(g,'#d5744033',M,M,3,h)
  for(const x of [M-8,M+w+8]){
    for(let j=0;j<=H;j++){
      const y=M+j*T
      if(j===0||j===H||j%3===2)foliage(g,x,y,j+1)
      if(j%3===0)foliage(g,x+2,y-7,j)
    }
  }
  for(const y of [M-9,M+h+9]){
    for(const a of [0,1,5,6,10,14,15]){
      const x=M+a*T
      foliage(g,x,y,a)
      foliage(g,x+9*(a%2?1:-1),y+1,a+1)
    }
  }
  return g.canvas
}
export function block(type,variety) {
  return sprite('tile'+type+variety,g=>{
    const b=(...v)=>bevel(g,...v),r=(...v)=>box(g,...v)
    b('#bd703d57',1,6,31,26,4)
    if(type==='#'){
      // Salt-worn blocks with a carved inset and bright upper lip.
      b('#195674',0,0,32,31,4);b('#218fa4',2,2,28,27,3)
      b('#40c7c3',3,4,26,23)
      r('#5cddd1',4,25,5,3);r('#1da8af',19,23,7,5)
      b('#1d8996',1,1,30,23,3)
      b('#b2fff0',2,1,28,21,3);b('#76e8d7',3,4,26,18)
      b('#55cfbe',6,6,20,13);b('#9bf1d8',7,8,18,12);b('#71ddc9',8,8,16,10)
      r('#e6ffed',4,2,10,2);r('#e6ffed',3,4,3,3)
      r('#31aeaf',26,18,3,2);r('#b6ffe4',9,9,5,1)
      r('#37b9b0',23,26,2,3)
    }else if(type==='x'){
      b('#813e29',1,1,30,30,3);b('#b55725',2,2,28,27)
      b('#ff9b32',2,1,28,25);b('#8a401e',4,4,24,20)
      for(let j=0;j<4;j++){
        const x=5+6*j
        r('#d97025',x,5,5,18);r('#ef8730',x+1,6,3,14)
      }
      for(let i=0;i<21;i++){
        const y=4+Math.round(i*.78)
        for(const x of [4+i,24-i]){
          r('#a54a21',x,y,4,5);r('#ffbe51',x,y,4,3)
          r('#ffe386',x,y,3,1)
        }
      }
      for(const y of [2,22]){
        r('#a84c1b',3,y+1,26,4);r('#ffa534',3,y,26,3);r('#ffdf75',4,y,24,1)
        for(const x of [4,26])r('#964321',x,y+1,2,2)
      }
      r('#d06b26',5,27,5,2);r('#813c22',22,27,2,3)
    }else{
      bevel(g,'#066e54',1,4,30,26,5)
      for(const [x,y] of [[8,20],[21,21],[16,10]]){
        g.save();g.translate(x,y);g.scale(.85,.9);foliage(g,0,0,variety+(x===16?0:1));g.restore()
      }
    }
  })
}
