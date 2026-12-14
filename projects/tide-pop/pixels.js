// Original sprites on an integer pixel grid. Shared by the board and the HUD.
export const ink='#192c50'
export const colors=[
  ['#2378e5','#42c9ff','#b5f7ff','#17498c'],
  ['#e83e65','#ff838f','#ffcad2','#a42352'],
  ['#ec8121','#ffbe3f','#fff193','#a44b27'],
  ['#10a569','#64e891','#c5ff8e','#0d6865']
]
export function surface(w,h=w){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const g=c.getContext('2d')
  g.imageSmoothingEnabled=false
  return g
}
export function box(g,c,x,y,w,h){
  g.fillStyle=c
  g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))
}
export function oval(g,c,x,y,rx,ry=rx){
  for(let i=-ry;i<=ry;i++){
    const w=Math.round(rx*Math.sqrt(1-i*i/((ry+.22)**2)))
    box(g,c,x-w,y+i,2*w+1,1)
  }
}
export function bevel(g,c,x,y,w,h,r=2){
  box(g,c,x+r,y,w-r*2,h)
  box(g,c,x,y+r,w,h-2*r)
  if(r>1)box(g,c,x+1,y+1,w-2,h-2)
}
export function spark(g,x,y,c='#fff'){
  box(g,c,x-2,y,5,1);box(g,c,x,y-2,1,5);box(g,c,x-1,y-1,3,3)
}
export function star(g,x,y,c){
  for(const [i,width] of [1,1,2,2,6,5,4,3,4,4,4].entries()){
    box(g,c,x-width,y+i-5,width*2+1,1)
    if(i>8)g.clearRect(x-(i-9),y+i-5,(i-9)*2+1,1)
  }
}
export function stamp(g,pattern,palette,x,y){
  pattern.forEach((line,j)=>[...line].forEach((symbol,i)=>{
    if(palette[symbol])box(g,palette[symbol],x+i,y+j,1,1)
  }))
}
const spriteCache=new Map()
export function sprite(key,paint,w=32,h=w) {
  if(!spriteCache.has(key)){
    const g=surface(w,h)
    paint(g)
    spriteCache.set(key,g.canvas)
  }
  return spriteCache.get(key)
}
export function mascot(skin,look=0,blink=false,avatar=skin) {
  return sprite('pet'+[skin,look,blink,avatar].join(','),g=>{
    const [dark,mid,lit,deep]=colors[skin]
    const o=(...v)=>oval(g,...v),r=(...v)=>box(g,...v),b=(...v)=>bevel(g,...v)
    const kind=((avatar%4)+4)%4
    // Feet, flippers and a white bib
    for(const [x,f] of [[9,1],[22,-1]]){
      o(ink,x,32,4,3);o(deep,x,32,3,2)
      r(mid,x-2,31,4,1)
      o(ink,x-2*f,26,4,4);o(mid,x-2*f,26,2,3)
    }
    b(ink,7,20,18,13,3);b(dark,9,21,14,11);b('#fffaea',11,24,10,7)
    r('#ffb631',10,25,12,2);r('#fff8b6',14,25,4,3)
    // Identifiable silhouettes, even at phone size
    if(kind===0){
      stamp(g,['      III','    IIILI','   IILLMI','  ILLMMDI',' IIMMMDI','IMMMMMDI','IIIIIIII'],{I:ink,L:lit,M:mid,D:dark},9,0)
    }
    if(kind===1)for(const x of [6,19]){
      b(ink,x,-1,7,14);b(mid,x+1,0,5,12);r('#ffecde',x+2,2,3,7)
    }
    if(kind===2)for(const x of [3,20]){
      b(ink,x,2,9,12);b(mid,x+2,4,5,8,1);r('#ff8d73',x+3,6,3,5)
    }
    if(kind===3)for(const x of [8,23]){
      o(ink,x,7,6);o(mid,x,7,4);o('#ffffd9',x,7,3);o(ink,x,6,1,2)
    }
    o(ink,15,16,14,11);o(ink,16,16,14,11)
    b(ink,1,13,30,12,4);b(deep,3,12,26,12,3)
    o(dark,15,15,12,10);o(dark,16,15,12,10)
    b(dark,3,11,26,11,3);o(mid,15,13,12,7);o(mid,16,13,12,7)
    r(mid,5,10,22,6);r(lit,8,8,6,2);r('#fff',7,10,3,2)
    if(kind===0||kind===2)for(const x of [9,21]){
      r(ink,x,10,2,3)
      r('#fff',x,10,1,1)
    }
    if(kind===2){r(dark,13,6,2,4);r(dark,17,6,2,4)}
    if(kind===1){r('#ffe1da',14,10,4,2);r('#982b50',15,10,2,1)}
    if(kind===3){r(deep,13,10,2,1);r(deep,17,10,2,1)}
    b(deep,5+look,13,22,12,3)
    b('#f5ba89',6+look,14,20,11,3)
    b('#fff3ce',6+look,15,20,9,3)
    if(kind===0)for(const x of [8,12,18,22]){r('#fff',x+look,14,2,2);r('#fff',x+look,16,1,1)}
    for (const x of [10,19]) {
      r('#ff9386',x===10?8+look:21+look,21,3,2)
      if(blink)r(ink,x+look,19,3,1)
      else {r(ink,x+look,17,3,5);r('#fff',x+look,17,1,2)}
    }
    r(ink,15+look,21,2,1)
    if(avatar>=4||avatar<0){
      spark(g,24,12,['#fff','#ffe053','#ff91ba','#aef8ff'][Math.abs(Math.floor(avatar/4))%4])
    }
  },32,36)
}
export function balloon(g,x,y,r=10,skin=0){
  const [dark,mid,lit,deep]=colors[skin]
  oval(g,deep,x,y,r)
  oval(g,dark,x,y,r-1)
  oval(g,mid,x,y-1,r-2,r-3)
  oval(g,lit,x-1,y-3,r-4,r-5)
  oval(g,mid,x+1,y-1,r-5,r-5)
  box(g,'#fff',x-5,y-5,4,3);box(g,'#fff',x-3,y-6,3,1)
  box(g,lit,x+3,y+4,3,2)
}
export function icon(type) {
  return sprite('icon'+type,g=>{
    const r=(...a)=>box(g,...a)
    if(type==='capacity'){
      bevel(g,ink,10,0,6,6,1);r('#ffd654',11,1,4,3)
      balloon(g,11,13,10)
      r('#fff',16,14,2,6);r('#fff',14,16,6,2)
    } else if(type==='range'){
      stamp(g,['      kk','      krk','     krrk','     krork','    kroork','   krroork k','  krrooyorkrk',' kroooyyoorrrk',' kroyyyyyoorok','krooyywwyyyoork','krooywwwwyoorrk','krooywwwwyooork',' krooywwyyorrk',' krryyyyyoorrk','  krrooooorrk','    krrrrrk','     kkkkk'],{k:'#8a273c',r:'#ff4931',o:'#ff9721',y:'#ffe73c',w:'#fffadd'},4,3)
    } else if(type==='speed'){
      stamp(g,['        iiiiiii','       iwwwwwwi','       iwbbbwbi','  iiiiiiwbbbbbii','       ibsssbbi','    iiisbbbbssi','      iwbbbsbbii','    iwwbbbbsbbbbi','  iiwwbbbbsbbbbbi',' iyywbbbbbbwwwwwi','iyyyywbbwwwwwwwwi','iwwwwwwwiiiiiiii','iiiiiiii'],{i:ink,w:'#fff',s:'#1264b2',b:'#27dccc',y:'#ffce40'},3,5)
    } else if(type==='shield'){
      stamp(g,['      i','    iiwii',' iwwwlwwwii','iwwlllllwwwi','iwlgglwgglwi','iwlgglwgglwi','iwlwwwwwglwi',' iwgglwggwi',' iwgglwggwi','  iwggggwi','   iwggwi','    iwwi','     ii'],{i:'#13586e',w:'#effff6',l:'#a0ff5a',g:'#17c988'},6,5)
    } else if(type==='heart'||type==='empty'){
      stamp(g,[' iii  iii ','ihhhiihrri','ihwwrhrrri','iwhhhrrrri','ihhrrrrrri',' isrrrrsi ','  isrrsi  ','   issi   ','    ii    '],type==='heart'?{i:'#87243e',h:'#ff7372',w:'#fff',r:'#fe374c',s:'#d82142'}:{i:'#72889d',h:'#b0c3cb',r:'#b0c3cb',s:'#95a8ba',w:'#b0c3cb'},0,0)
    } else if(type==='clock'){
      oval(g,'#de8829',12,12,11);oval(g,'#ffda54',12,11,10)
      oval(g,'#ffffee',12,11,8);r(ink,11,5,2,8);r(ink,13,11,4,2)
    }
  },type==='heart'||type==='empty'?10:24,type==='heart'||type==='empty'?9:24)
}
export function canvasOf(image,cls=''){
  const g=surface(image.width,image.height)
  g.drawImage(image,0,0);g.canvas.className=cls
  return g.canvas
}
