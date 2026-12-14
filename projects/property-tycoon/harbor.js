// A small coastal town printed on the centre of the board. All art is local.
function home(x,y,roof,wall,s=1){
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke="#487475" stroke-width="2.7" stroke-linejoin="round">
    <path d="M2 0V-44L24 -65 46 -44V0Z" fill="${wall}"/>
    <path d="M-3 -43L24 -70 51 -43 47 -38 24 -60 0 -38Z" fill="${roof}"/>
    <path d="M10 -30h8v10h-8zm19 0h8v10h-8zM19 0v-14h11V0" fill="#6da0ad"/>
    <circle cx="24" cy="-44" r="3" fill="#fff1be"/>
  </g>`
}
const clouds=[[19,155,1.18],[223,64,.36],[542,79,.44],[733,130,1.2],[618,168,.53],[253,164,.69],[-43,252,.72],[850,238,.8]]
const greens=[[1,387,30],[28,377,24],[52,388,17],[66,391,16],[153,390,29],[182,387,16],[215,395,16],[703,395,17],[725,395,25],[765,388,19],[834,381,37],[878,377,34],[900,363,31]]
export function harbor(){
  const art=document.createElementNS('http://www.w3.org/2000/svg','svg')
  art.setAttribute('class','harbor')
  art.setAttribute('viewBox','0 0 900 600')
  art.setAttribute('aria-hidden','true')
  art.setAttribute('preserveAspectRatio','none')
  art.innerHTML=`<defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#91d8ef"/><stop offset=".66" stop-color="#e5f7ed"/><stop offset="1" stop-color="#fff3bd"/></linearGradient>
    <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#74c9c3"/><stop offset="1" stop-color="#a6e9d8"/></linearGradient>
    <linearGradient id="sand" x2="0" y2="1"><stop stop-color="#fff7d7"/><stop offset="1" stop-color="#ffdf99"/></linearGradient>
    <path id="fluff" d="M2 0Q-8 -23 22 -21C26 -58 72 -61 83 -31Q106 -44 118 -19Q145 -20 147 -1Q77 8 2 0Z"/>
    <path id="gull" d="M0 0Q11 -4 17 6Q20 -6 33 -7" fill="none" stroke="#457e8a" stroke-width="4" stroke-linecap="round"/>
    <path id="bright" d="M0 -11Q1 -2 8 0Q1 1 0 11Q-2 2 -8 0Q-1 -2 0 -11" fill="#fffef3"/>
  </defs>
  <path fill="url(#sky)" d="M0 0H900V600H0Z"/>
  <g transform="translate(175 121)">
    <circle r="38" fill="#ffe681" stroke="#fffcc7" stroke-width="6"/>
    <g stroke="#fffed4" stroke-width="5" stroke-linecap="round">${Array.from({length:12},(_,i)=>'<path d="M49 0h9" transform="rotate('+i*30+')"/>').join('')}</g>
  </g>
  <g fill="#fffef4">${clouds.map(([x,y,s])=>'<use href="#fluff" transform="translate('+x+' '+y+') scale('+s+')"/>').join('')}</g>
  <use href="#gull" x="682" y="104"/><use href="#gull" transform="translate(642 122) scale(.65)"/>
  <use href="#gull" transform="translate(101 202) scale(.57)"/>
  <path fill="#aedbd1" d="M0 288Q33 246 74 293T205 339Q255 340 312 392H565Q627 327 688 342Q741 273 791 298Q840 230 900 253V420H0Z"/>
  <path fill="#8bc9b7" d="M0 319Q54 265 111 345Q209 325 298 400H607Q664 363 717 361Q785 282 841 310Q880 278 900 284V405H0Z"/>
  <g opacity=".9">
  ${home(-17,398,'#df7a55','#fff3bb',1.34)}
  ${home(45,399,'#488898','#ffde91',.96)}
  ${home(91,395,'#e28a53','#ffefd0',1.07)}
  ${home(178,397,'#5697a6','#fff2c8',.73)}
  ${home(736,397,'#e78a5c','#fff1bd',.85)}
  ${home(855,381,'#568997','#ffe7a0',1.14)}
  </g>
  <g stroke="#40616b" stroke-width="3.3" stroke-linejoin="round" transform="translate(815 374) rotate(4)">
    <path d="M-24 4L-15 -101H15L25 4Z" fill="#fff9df"/>
    <path fill="#e6775b" stroke="none" d="M-15 -91H15L18 -67H-18ZM-21 -42H20L22 -18H-22Z"/>
    <path d="M-17 -102V-130H17V-102Z" fill="#ffdf76"/>
    <path d="M0 -130v28M0 -153v11"/>
    <path d="M-24 -128L0 -145 24 -128ZM-26 -104H26V-97H-26Z" fill="#e6704e"/>
    <path d="M-4 -71V-82H4V-71ZM-5 -30V-42H4V-30Z" fill="#587e89"/>
    <circle cy="-154" r="3" fill="#ffb942"/>
  </g>
  <g stroke="#5b9983" stroke-width="2.5">${greens.map(([x,y,r],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(i%2?'#addb86':'#80c891')+'"/>').join('')}</g>
  <path d="M0 396Q160 388 305 400H639Q821 395 900 383V600H0Z" fill="url(#sea)"/>
  <g fill="none" stroke="#e5fff0" stroke-linecap="round" stroke-width="5">
    <path d="M0 413h84m74 18h65m-32-18h41M0 453h57m670-42h78m46 13h55m-183 29h29m118 32h30M5 494h42m652 1h45"/>
  </g>
  <path d="M-20 532C98 571 171 534 247 469C338 387 428 391 558 411C671 428 694 581 920 532V632H-20Z" fill="url(#sand)" stroke="#fffdf1" stroke-width="10"/>
  <path d="M65 577q102 -2 175 -75M744 548q42 26 119 19" fill="none" stroke="#f7ca79" stroke-width="5" stroke-linecap="round"/>
  <g stroke="#54847d" stroke-width="3" stroke-linejoin="round">
    <g transform="translate(799 484)">
      <path fill="#f7fff6" d="M-42 0H44L31 16H-28Z"/>
      <path d="M0 0V-74M-5 -67L-7 -9H-36Q-34 -33 -5 -67Z" fill="#fff8da"/>
      <path d="M7 -54L7 -10H37Q34 -31 7 -54ZM0 -74l22 6-22 7Z" fill="#fb8765"/>
      <path d="M-49 17h95" stroke="#e1fff4" stroke-width="5" stroke-linecap="round"/>
    </g>
  </g>
  <g fill="#f2bf70">${[[60,555],[690,544],[756,581],[714,567],[201,569],[230,571],[822,583],[245,548],[151,592],[681,579]].map(([x,y])=>'<ellipse cx="'+x+'" cy="'+y+'" rx="5" ry="2.5"/>').join('')}</g>
  <g fill="#f58957" stroke="#b76549" stroke-width="2.3" stroke-linejoin="round"><path d="M715 538l7 11 13-1-9 10 3 13-12-6-12 7 3-13-11-8 14-2Z"/></g>
  <use href="#bright" x="84" y="449"/><use href="#bright" x="869" y="451"/><use href="#bright" x="737" y="478"/>
  <g stroke="#75563f" stroke-width="3" stroke-linejoin="round">
    <path d="M37 600l40-98h92l42 98" fill="#b47c52"/>
    <path d="M67 499h107l9 16H60ZM58 517H184L194 538H50ZM48 540H195L208 568H36ZM35 570H209L224 603H21Z" fill="#dfab68"/>
    <path d="M46 553h63m26 0h46M27 590h76m38-5h63M65 524h46" stroke="#c28c55"/>
    ${[[45,505],[191,505],[21,567],[220,567]].map(([x,y])=>'<g transform="translate('+x+' '+y+')"><path d="M-10 0v31q9 8 20 0V0" fill="#bc885b"/><ellipse rx="10" ry="5" fill="#ffe0a8"/><path d="M-10 9q10 5 20 0v7q-9 6-20 0Z" fill="#f6dfaf"/></g>').join('')}
  </g>`
  return art
}
