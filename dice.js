// The incoming pair is authoritative. This module only projects six faces of
// each cube, including the upward face at the end of the existing 500 ms cue.
const sides=[
  [[0,0,1],[1,0,0],[0,1,0]],
  [[1,0,0],[0,0,-1],[0,1,0]],
  [[0,1,0],[1,0,0],[0,0,-1]],
  [[0,-1,0],[1,0,0],[0,0,1]],
  [[-1,0,0],[0,0,1],[0,1,0]],
  [[0,0,-1],[-1,0,0],[0,1,0]]
]
const spots=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]]
const start=[[0,0],[0,-90],[90,0],[-90,0],[0,90],[0,180]]
const angle=a=>a*Math.PI/180
function rotate([x,y,z],ax,ay,az){
  const a=angle(ax),b=angle(ay),c=angle(az)
  const s=Math.sin,k=Math.cos
  const v=y*k(a)-z*s(a),w=y*s(a)+z*k(a)
  const u=x*k(b)+w*s(b)
  return [u*k(c)-v*s(c),u*s(c)+v*k(c),w*k(b)-x*s(b)]
}
export function visibleFaces(value,side,t){
  const spin=(1-t)**1.38
  const base=start[value-1]
  const turn=vec=>rotate(rotate(vec,base[0],base[1],0),
    -11+spin*407*side,side*(10+spin*312),side*(10+spin*107))
  return sides.map(([normal,u,v],n)=>({value:n+1,n:turn(normal),u:turn(u),v:turn(v)}))
    .filter(f=>f.n[2]>.00001).sort((a,b)=>a.n[2]-b.n[2])
}
const ink='#263f4a'
const disc=(ctx,x,y,rx,ry,color)=>{
  ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2)
  ctx.fillStyle=color;ctx.fill()
}
function shape(ctx,f){
  const [x,y]=f.n,[u,v]=f.u,[a,b]=f.v
  ctx.beginPath()
  for(const [i,j]of [[-1,-1],[1,-1],[1,1],[-1,1]])ctx.lineTo((x+i*u+j*a)*30,(y+i*v+j*b)*30)
  ctx.closePath()
}
function cube(ctx,value,side,t){
  const faces=visibleFaces(value,side,t)
  const arc=(a,b)=>t>a&&t<b?4*(t-a)*(b-t)/((b-a)**2):0
  const h=54*arc(0,.58)+16*arc(.58,.84)+4*arc(.84,1)
  const x=142+side*(57+21*arc(0,.66)-6*(1-t))
  const scale=1+h/380
  // The lowest rounded corner must meet the same tabletop on every bounce.
  const f=faces[0]
  const radius=scale*(11+30*(Math.abs(f.u[1])+Math.abs(f.v[1])+Math.abs(f.n[1])))
  const ground=157+side*2
  const y=ground-h-radius
  disc(ctx,x,ground-3,43-h*.26,9-h*.085,'rgba(34,78,76,'+(.26-h*.003)+')')
  ctx.save()
  ctx.translate(x,y);ctx.scale(scale,scale)
  ctx.lineJoin='round'
  for(const f of faces){
    shape(ctx,f)
    ctx.lineWidth=22;ctx.strokeStyle=ink;ctx.stroke()
    ctx.fillStyle=ink;ctx.fill()
  }
  for(const f of faces){
    const [x,y,z]=f.n
    const shade=z>.8?'#fffcf1':y>.2?'#e5c7a2':x>.32?'#eaddc8':'#fff1d6'
    shape(ctx,f)
    ctx.lineWidth=14;ctx.strokeStyle=shade;ctx.stroke()
    ctx.fillStyle=shade;ctx.fill()
    ctx.save()
    ctx.transform(f.u[0],f.u[1],f.v[0],f.v[1],x*37,y*37)
    if(z>.75){
      ctx.beginPath();ctx.roundRect(-33,-33,66,66,9)
      ctx.strokeStyle='#ffffff';ctx.lineWidth=3;ctx.stroke()
    }
    const red=f.value===1||f.value===4
    for(const dot of spots[f.value-1]){
      const a=(dot%3-1)*19,b=(Math.floor(dot/3)-1)*19,r=f.value===1?10:6.1
      disc(ctx,a,b,r,r,red?'#af392d':'#183c43')
      disc(ctx,a,b+1.4,r-.65,r-1,red?'#ed5540':'#365863')
      disc(ctx,a-1.5,b-1.8,1.5,1.1,'#ffffff77')
    }
    ctx.restore()
  }
  ctx.restore()
  const impact=arc(.58,.83)+.55*arc(.84,1)
  if(impact>0){
    ctx.save()
    ctx.translate(x+side*41,141)
    ctx.scale(side,1)
    ctx.lineCap='round';ctx.strokeStyle='#fffdea';ctx.lineWidth=impact*5
    for(let a=-1;a<=1;a++){
      ctx.beginPath()
      ctx.moveTo(8,a*7);ctx.lineTo(8+17*impact,10*a+a*8*impact)
      ctx.stroke()
    }
    ctx.restore()
  }
}
let frame
export function drawPair(box,values,roll){
  cancelAnimationFrame(frame)
  const canvas=document.createElement('canvas')
  canvas.width=1008;canvas.height=759
  canvas.setAttribute('aria-hidden','true')
  const ctx=canvas.getContext('2d')
  ctx.scale(3,3)
  ctx.translate(26,58)
  box.replaceChildren(canvas)
  const start=performance.now()
  const draw=now=>{
    const elapsed=Math.max(0,now-start)
    ctx.clearRect(-26,-58,336,253)
    for(let i=0;i<2;i++){
      const t=roll?Math.max(0,Math.min(1,(elapsed-30*i)/(470-30*i))):1
      cube(ctx,values[i],i===0?-1:1,t)
    }
    if(roll&&elapsed<470)frame=requestAnimationFrame(draw)
    else{
      box.dataset.face=values.join('-')
      box.classList.remove('rolling')
    }
  }
  delete box.dataset.face
  box.classList.toggle('rolling',roll)
  draw(start)
}
