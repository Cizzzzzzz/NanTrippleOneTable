import {portrait} from './identity.js'

// Cosmetic choices live on this table in this tab only. No SDK writes or rule state.
export const roles=[
  {id:'self',name:'我自己',tint:'#c0e5fb'},
  {id:'captain',name:'橘子船长',tint:'#ffe4a2',fur:'#ffac50',coat:'#3884af'},
  {id:'courier',name:'桃桃邮差',tint:'#ffd6d9',fur:'#fff4eb',coat:'#e76153'},
  {id:'chef',name:'团团大厨',tint:'#b6e7da',fur:'#fffcf3',coat:'#fffdf5'},
  {id:'artist',name:'豆豆画家',tint:'#cfebac',fur:'#95d27d',coat:'#faac4a'},
  {id:'pilot',name:'栗子飞行员',tint:'#e3d6fa',fur:'#c38a55',coat:'#8d6350'}
]
const chosen=new Map()
const key=(v,p)=>'costume:'+JSON.stringify([v.gameId,v.matchId,p.id])
export function selectedRole(v,p){
  const k=key(v,p)
  let id=chosen.get(k)
  if(!id)try{id=sessionStorage.getItem(k)}catch{}
  return roles.find(r=>r.id===id)??roles[0]
}
export function selectRole(v,id){
  const p=v.players.find(p=>p.id===v.me.id&&p.seat===v.me.seat)
  const role=roles.find(r=>r.id===id)
  if(!p||!role||!v.canAct||v.status!=='active')return false
  const k=key(v,p)
  chosen.set(k,id)
  try{
    if(id==='self')sessionStorage.removeItem(k)
    else sessionStorage.setItem(k,id)
  }catch{}
  return true
}
const ink='#333d46',cream='#fff8e5'
const circle=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const ellipse=(x,y,a,b,c)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`
const path=(d,c='none')=>`<path d="${d}" fill="${c}"/>`
const pair=part=>part+'<g transform="translate(120) scale(-1 1)">'+part+'</g>'
const flat=part=>'<g stroke="none">'+part+'</g>'
const eye=(x,y)=>ellipse(x,y,3.9,5.7,'#323842')+circle(x-1,y-2,1.25,'white')
function head({id,fur}){
  const cat=id==='captain',bunny=id==='courier',chef=id==='chef',frog=id==='artist',bear=id==='pilot'
  let behind='',features='',hat=''
  if(cat){
    behind=pair(path('M20 56Q12 18 20 19Q30 20 44 36Z',fur)+flat(path('M23 42L21 27 34 36Z','#fa8277')))
    features=flat(path('M29 67Q42 65 53 53Q60 47 67 53Q78 65 91 67Q87 85 60 87Q33 84 29 67',cream)+
      pair(path('M17 59l14 4-13 2zM19 70l13-2-10 6Z','#dc7037')))
    hat='<g transform="rotate(-9 60 28)">'+path('M35 26Q19 11 46 9Q64 -1 79 10Q102 16 84 29Z','#fffdf2')+
      path('M35 25Q61 18 85 25L84 34Q61 29 36 35Z','#3c6582')+path('M36 35Q57 28 79 33Q56 45 36 35','#4c89ad')+
      circle(62,24,6,'#ffcf5d')+path('M62 21v6m-3-3h6')+'</g>'
  }else if(bunny){
    behind=pair(path('M32 43C8 13 27 -12 42 16L48 37Z',fur)+flat(path('M35 37Q22 11 31 12Q37 11 42 34Z','#f5a8a9')))
    hat=path('M32 30Q38 5 61 10Q84 10 89 30L82 35H35Z','#de5c50')+
      path('M31 31Q61 25 87 31Q78 43 32 35Z','#ad4943')+
      '<g stroke-width="2"><rect x="49" y="15" width="19" height="12" rx="2" fill="#fff3ce"/>'+path('M50 16l9 7 8-7')+'</g>'
    features=flat(ellipse(60,73,16,11,'white'))
  }else if(chef){
    behind=pair(circle(26,37,14,ink))
    features=flat(pair(ellipse(41,60,12,14,'#38434f')+ellipse(42,60,5.4,7,cream)))
    hat=path('M34 32L33 24C14 14 34 1 45 10C48 -1 70 -1 73 9C91 0 104 23 86 25L85 33Z','white')+
      path('M34 32Q61 27 86 32L86 39Q61 35 34 39Z',cream)+path('M49 18l2 7m18-7-2 7')
  }else if(frog){
    behind=pair(circle(35,41,18,fur))
    features=flat(pair(circle(35,41,16,fur))+ellipse(60,78,29,10,'#e0ef9f'))
    hat='<g transform="rotate(12 70 21)">'+path('M65 12L67 4 75 5 74 13','#ae343d')+
      path('M37 26Q31 13 58 9Q91 4 98 18Q103 24 91 29Z','#e85456')+
      path('M41 25Q63 22 91 26L87 32 44 30Z','#b54045')+'</g>'
  }else if(bear){
    behind=pair(circle(27,37,15,fur)+circle(27,37,8,'#885236'))
    features=flat(ellipse(60,72,17,13,'#ffe5b4'))
    hat=path('M18 55C7 0 113 0 102 55L93 49Q84 31 60 37Q31 29 18 55Z','#9f674a')+
      path('M49 28h22v6H49Z','#fed57e')+
      pair(circle(38,28,14,'#ffcf63')+circle(38,28,10,'#6ac7dc')+flat(path('M30 29L39 19 44 21 33 32Z','#d6fafc')))
  }
  const mouth=frog?path('M44 64Q59 80 76 64Q59 91 44 64Z','#ed7773'):
    path('M56 67Q60 65 64 67L60 70Z',ink)+path('M60 70Q54 77 51 72M60 70Q66 77 69 72')
  const eyes=frog?pair(circle(35,43,10,cream)+flat(eye(36,44))):flat(pair(eye(42,59)))
  return behind+path('M17 59Q17 30 60 29Q103 30 103 59Q106 90 60 90Q14 90 17 59Z',fur)+
    features+flat(pair(ellipse(31,69,6,3,'#f28d7d')))+eyes+'<g stroke-width="2.6">'+mouth+'</g>'+hat
}
function body(role){
  const {id}=role,coat=role.coat??'var(--paint)',fur=role.fur??'#f2bd92'
  let detail=path('M40 91L60 102 80 91 77 86H43Z',cream)+circle(60,111,2.3,'#ffd156')
  if(id==='captain')detail+=path('M53 95l11-1 5 12-9-3-5 3Z','#f8634a')
  if(id==='courier')detail=path('M77 87L45 119H34L69 85Z','#ffc069')+path('M33 103h27v19H33Z','#f5b74f')+path('M33 103l13 9 14-9',cream)
  if(id==='chef')detail=path('M37 88L57 94 48 109 63 102 77 111 67 94 83 88Z','#d45146')+pair(circle(54,115,1.5,ink))
  if(id==='artist')detail+=path('M87 115L96 78 91 77 79 114Z','#b47846')+path('M90 78Q84 69 101 60Q104 83 90 78Z','#e75d55')
  if(id==='pilot')detail=path('M33 84L49 98 78 96 91 86 104 96 82 103 73 92 46 91Z','#ee624b')+path('M60 101v18')
  return pair(ellipse(43,125,14,7,'#4e545c'))+
    pair(path('M43 87Q30 85 21 104Q19 115 30 116L43 107Z',coat)+circle(27,110,7,fur))+
    path('M34 111Q35 81 60 81Q85 81 86 111V122Q58 126 34 122Z',coat)+detail
}
export function figure(person,role,token=false){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox',token?'10 2 100 97':'0 -2 120 140')
  svg.setAttribute('aria-hidden','true')
  svg.classList.add('figure')
  svg.innerHTML=`<g stroke="${ink}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">
    ${token?'':body(role)}
    <g class="faceArt">${role.id==='self'?'':head(role)}</g>
  </g>`
  if(role.id==='self'){
    const portraitArt=portrait(person).querySelector('svg g')
    if(portraitArt){
      portraitArt.firstElementChild.remove()
      const skin=portraitArt.querySelector('path[d^="M11 19"]')?.getAttribute('fill')
      if(skin)for(const hand of svg.querySelectorAll('circle[cy="110"]'))hand.setAttribute('fill',skin)
      portraitArt.setAttribute('transform','translate(2 -2) scale(2.42)')
      svg.querySelector('.faceArt').append(portraitArt)
    }else{
      const label=document.createElementNS(svg.namespaceURI,'text')
      label.setAttribute('text-anchor','middle')
      label.setAttribute('x',60);label.setAttribute('y',68);label.setAttribute('font-size',42)
      label.textContent=Array.from(person.name??'')[0]??'?'
      svg.querySelector('.faceArt').innerHTML=circle(60,51,39,cream)
      svg.querySelector('.faceArt').append(label)
    }
  }
  return svg
}
