import assert from 'node:assert/strict'

// Only move the rendered pieces in a test browser. No room state or dice changes.
// Probe the SVG nose, the guide, the ruler and the full hull at every stop.
export async function checkBow(table,width,height){
 const result=await table.evaluate(root=>{
  const up=matchMedia('(orientation:portrait)').matches
  const lanes=[...root.querySelectorAll('.route')]
  const failures=[]
  let worst=0,count=0
  const center=r=>up?r.y+r.height/2:r.x+r.width/2
  const ref=[]
  const check=(ok,issue)=>{if(!ok&&failures.length<8)failures.push(issue)}
  for(const [j,route] of lanes.entries()){
   const stations=route.querySelector('.stations')
   const original=stations.cloneNode(true)
   const points=[...stations.children]
   const boat=stations.querySelector('.barge'),bound=route.getBoundingClientRect()
   check(points.length===15,'station count')
   const live=boat.closest('.current')
   const tip=boat.querySelector('.prow')
   check(Math.abs((up?tip.getBoundingClientRect().top:tip.getBoundingClientRect().right)-center(live.querySelector('.tick').getBoundingClientRect()))<.5,'live bow')
   for(const [n,p] of points.entries()){
    for(const [i,step] of points.entries()){
     step.classList.toggle('current',i===n)
     step.classList.toggle('past',i<n)
    }
    p.append(boat)
    const h=boat.getBoundingClientRect(),b=tip.getBoundingClientRect(),guide=boat.querySelector('.bearing').getBoundingClientRect()
    const t=p.querySelector('.tick').getBoundingClientRect()
    const stop=center(t)
    if(j===0)ref.push(stop)
    const offset=Math.max(Math.abs((up?h.top:h.right)-stop),Math.abs((up?b.top:b.right)-stop),
     Math.abs(center(guide)-stop),Math.abs(ref[n]-stop),
     Math.abs(up?guide.left-t.x-t.width/2:guide.bottom-t.y-t.height/2),
     Math.abs(up?guide.right-b.x-b.width/2:guide.top-b.y-b.height/2))
    worst=Math.max(worst,offset);count++
    const label=j+'/'+n
    check(offset<.5,label+' error '+offset)
    check(h.left>=bound.left-.5&&h.right<=bound.right+.5&&h.top>=bound.top-.5&&h.bottom<=bound.bottom+.5,label+' hull clipped')
    check(up?h.left>t.right:h.bottom<t.top,label+' hull touches marker')
    check(t.width>=12&&t.height>=12,label+' marker hidden')
    let prev
    for(const q of points){
     const dot=q.querySelector('.tick').getBoundingClientRect()
     if(dot.width<=5)continue
     const pos=center(dot),radius=dot.width/2+(p===q?2:0)
     if(prev)check(Math.abs(pos-prev.pos)+.6>=prev.radius+radius,label+' tick overlap '+prev.index+' & '+q.dataset.stop)
     prev={pos,radius,index:q.dataset.stop}
    }
   }
   stations.replaceWith(original)
  }
  return {count,worst,failures}
 })
 console.log('bow',width,height,result.count,'positions, max delta',result.worst.toFixed(3),'CSS px')
 assert.equal(result.count,45)
 assert.deepEqual(result.failures,[],width+'x'+height+' '+result.failures.join(', '))
}
