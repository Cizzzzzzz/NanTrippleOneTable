import icons from './icons.js'
export const ic=name=>icons[name]??''
export const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const faces=['fish','cat','sun','ship','clover','moon','feather','planet']
export function avatar(i){
 return `<span class="avatar a${i%8}" title="头像 ${i}">${ic(faces[i%8])}</span>`
}
export {help} from './guide.js'
// Static cartographic texture, painted once per size. Only the ships move.
export function ocean(canvas,hero=false){
 const draw=()=>{
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const d=Math.min(2,devicePixelRatio||1),g=canvas.getContext('2d')
  canvas.width=w*d;canvas.height=h*d;g.scale(d,d)
  let seed=27
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(let i=0;i<w*h/16;i++){
   g.fillStyle=i%2?'#fff9d710':'#001e3016';g.fillRect(rand()*w,rand()*h,rand()*2,1)
  }
  g.strokeStyle='#afe9d414';g.lineWidth=1
  for(let i=0;i<w;i+=67){g.beginPath();g.moveTo(i,0);g.lineTo(i,h);g.stroke()}
  for(let i=0;i<h;i+=67){g.beginPath();g.moveTo(0,i);g.lineTo(w,i);g.stroke()}
  for(let i=0;i<w*h/1600;i++){
   let x=rand()*w,y=rand()*h,l=3+rand()*9
   g.strokeStyle=i%5?'#c9ffe833':'#faffe66b';g.lineWidth=rand()*1.2+.4
   g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5,y-2,x+l,y);g.quadraticCurveTo(x+l*1.5,y+2,x+2*l,y);g.stroke()
  }
  for(const [x,y,r] of [[.98,.44,.22],[.1,.96,.17],[.55,-.05,.12]]){
   g.save();g.translate(w*x,h*y);g.scale(1,.7)
   for(let j=0;j<6;j++){
    g.beginPath()
    for(let k=0;k<=240;k++){
     const a=2*Math.PI*k/240,m=(1+.09*Math.sin(5*a)+.03*Math.cos(11*a)+.025*Math.cos(17*a))*(Math.min(w,h)*r+j*10)
     g.lineTo(m*Math.cos(a),m*Math.sin(a))
    }
    g.strokeStyle='rgba(174,251,221,'+(.23-j*.03)+')';g.stroke()
   }g.restore()
  }
  if(hero){
   g.setLineDash([6,10]);g.strokeStyle='#ffe7aab3';g.lineWidth=2
   g.beginPath();g.moveTo(.02*w,.81*h);g.bezierCurveTo(.36*w,.91*h,.15*w,.53*h,.46*w,.58*h);g.bezierCurveTo(.84*w,.67*h,.35*w,.15*h,.78*w,.14*h);g.stroke()
   g.setLineDash([])
  }
  g.save();g.translate(w*(hero?.49:.71),h*(hero?.33:.5))
  const r=Math.min(h*.27,w*.16)
  for(let i=0;i<72;i++){
   g.rotate(Math.PI/36)
   g.strokeStyle='#fff5bf45'
   g.beginPath();g.moveTo(0,r);g.lineTo(0,r*(i%3?.964:.92));g.stroke()
   if(i%9===0){
    g.beginPath();g.moveTo(0,-r*(i%18?.68:1.13));g.lineTo(r*.11,0);g.lineTo(0,0);g.fillStyle='#fff2c325';g.fill()
    g.lineTo(-r*.11,0);g.closePath();g.stroke()
   }
  }
  for(const f of [.91,1.02]){g.beginPath();g.arc(0,0,r*f,0,Math.PI*2);g.stroke()}g.restore()
 }
 const observer=new ResizeObserver(draw)
 observer.observe(canvas)
 return ()=>observer.disconnect()
}
