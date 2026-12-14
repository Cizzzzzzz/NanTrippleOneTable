// Small orthographic streets. Every coordinate is in the drawing's local space.
// Only pre-defined geometry and colours are used in the SVG, never player text.
const ink='#263e4a',cream='#fff1bf',sun='#ffca55',glass='#23628a'
const styles=[
  // district, silhouette, sunlit roof, shaded roof, ridge, wall, return wall
  ['榕城','arcade','#f57046','#be3e32','#ffc365','#ffefb4','#e49753'],
  ['西堤','gable','#43b7de','#2676b9','#a2edfb','#fff9d5','#8ebcc6'],
  ['云台','chalet','#ffb429','#d96326','#ffe976','#fff1ba','#d88a55'],
  ['文昌','clock','#b48aea','#7152ae','#fad4ff','#ffe7c4','#d49090'],
  ['青浦','pavilion','#31c99f','#12777c','#abf591','#fff3ca','#e29e62'],
  ['海湾','villa','#fa7272','#bd3b55','#ffd28b','#fff6d7','#f1ac72'],
  ['星洲','terrace','#518ee8','#3550a8','#93deff','#dff9fc','#73a6db']
].map(([district,shape,roof,dark,ridge,wall,side])=>({district,shape,roof,dark,ridge,wall,side}))
const path=(d,fill='none',width=2.4,stroke=ink)=>
  `<path d="${d}" fill="${fill}" stroke="${width?stroke:'none'}" stroke-width="${width}"/>`
const line=(d,color,width=2)=>path(d,'none',width,color)
const dot=(x,y,r,fill,width=2)=>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${width}" stroke="${width?ink:'none'}"/>`
const place=(x,y,k,content,flip=false)=>
  `<g transform="translate(${x} ${y}) scale(${flip?-k:k} ${k})">${content}</g>`
const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
const star=path('M0 -9 2.8 -3 9 -2 4 2.5 5.5 9 0 5.6 -5.5 9 -4 2.5 -9 -2 -2.8 -3Z','#ffdf48',1.6)
function tree(kind){
  if(kind==='palm')return line('M0 0Q6 -15 0 -34',ink,7)+line('M0 0Q6 -15 0 -34','#edac59',3.5)+
    path('M0 -34Q-13 -48 -22 -29L-10 -32 -12 -29 -1 -32Q-17 -30 -11 -13L1 -30Q4 -16 18 -19L7 -31Q19 -27 24 -31Q15 -45 2 -35Q11 -50 2 -51Z','#32b981')+
    line('M1 -35Q-8 -42 -16 -34M4 -35Q10 -40 16 -35','#c9ec63',2.6)
  const pine=kind==='pine'
  return path('M-3 0V-22H3V0Z','#c48040',2)+
    (pine?path('M0 -54 -12 -32H-7L-16 -18H-10L-20 -6H18L9 -19H14L5 -32H11Z','#289970')+
       path('M0 -49 -9 -34H-4L-12 -20H-6L-15 -9H-4Z','#89da54',0)
      :path('M0 -10C-21 -9 -22 -27 -14 -32Q-13 -50 0 -49Q13 -49 13 -34C26 -18 11 -8 0 -10Z','#38ab72')+
       path('M-12 -20Q-20 -28 -11 -32Q-10 -48 0 -46Q9 -46 9 -36Q7 -21 -12 -20Z','#8ad940',0)+
       line('M-7 -35Q-6 -42 0 -42','#eaff91',3))
}
const flowerBed=path('M0 0Q-5 -9 3 -10Q5 -19 13 -14Q22 -17 24 -9Q33 -9 29 1Z','#48b74d',2)+
  path('M1 -5Q5 -15 10 -10Q15 -17 21 -7Z','#bde956',0)+
  dot(7,-6,2.5,'#fff7c8',0)+dot(14,-10,2.8,'#ff6850',0)+dot(21,-5,2.7,'#ffce43',0)
function ground(g,variant){
  const water=[1,4,5].includes(g)
  const kind=g===5?'palm':[2,3,6].includes(g)?'pine':'pear'
  return path('M1 77Q1 65 29 60L101 52Q153 53 163 72Q166 86 132 91L95 99 32 94Q1 91 1 77Z','#457a8038',0)+
    path('M6 76V70L91 50 157 68V76Q157 81 141 85L87 96Q80 98 72 96L16 85Q6 83 6 76Z',water?'#339dc2':'#bb7e46',2)+
    path('M9 67 64 52Q75 49 89 51L147 62Q168 68 148 77L87 91Q79 93 69 90L14 79Q0 75 9 67Z',water?'#76dded':'#a2db59',2.1)+
    path('M13 70 74 55 145 66 94 82 69 85Z',water?'#a8d965':'#c4e95d',0)+
    path('M23 69 81 56 136 69 81 86Z','#ffdaa0',1.5,'#8d714d')+
    (water?line('M15 74l10 2m83 7 13 -3m4 -1 9 -2M46 82l11 2','#f4ffff',2.4):line('M12 72l11 3m94 7 21 -5','#eaff94',2))+
    place(variant?22:26,72,variant ? .96 : .76,tree(kind),true)+
    place(135,68,variant ? .7 : 1.08,tree(kind))+
    place(variant?147:13,73,.51,tree(kind))
}
function windowPane(lit){
  return path('M0 0H10V14H0Z',lit?sun:glass,2)+
    path('M1 1H9L1 10Z',lit?'#fff8a5':'#74deff',0)+line('M5 1V13M1 6H9',lit?'#b66929':ink,1.35)
}
const door=path('M0 22V7Q1 -1 7 0Q14 0 14 7V22Z','#9e422e',2.1)+
  path('M2 19V7Q3 2 7 2V19Z','#db723b',0)+dot(10,13,1.4,sun,0)
const awning=(roof,light)=>path('M-3 0H41L44 8Q42 13 36 10Q32 14 27 10Q22 14 17 10Q13 14 8 10Q2 14 -1 10L-6 9Z',roof,2.2)+
  path('M4 1H11L9 9Q4 13 1 9ZM18 1H25L26 9Q22 13 18 9ZM32 1H38L41 9Q36 13 33 9Z',light,0)
// A different roofline, shop front and garden for each neighbourhood.
function roofOf(c){
  const {shape,roof,dark,ridge,wall}=c
  if(shape==='terrace')return path('M2 27 25 16 69 22V35L46 45 2 39Z',dark)+
    path('M2 27 25 16 69 22 46 33Z',ridge)+path('M2 27 46 33V45L2 39Z',roof)+
    path('M14 14 31 6 56 10V23L40 30 14 26Z',wall)+path('M14 14 31 6 56 10 40 18Z',roof)+
    line('M20 20l14 2M8 32l32 5',cream,2.4)
  if(shape==='pavilion')return path('M1 26Q16 30 23 12L47 6Q56 21 71 18Q66 29 47 40Q22 43 1 26Z',dark)+
    path('M1 26Q19 31 24 12Q34 35 52 32Q20 46 1 26Z',roof)+
    path('M24 12 47 6Q53 19 71 18L52 32Q34 35 24 12Z',roof)+
    line('M1 26Q20 41 52 32L71 18M20 9L48 3',ink,5)+
    line('M1 25Q20 40 52 31L71 17M20 8L48 2',sun,2.6)+
    line('M30 14Q37 28 50 28M40 10Q48 23 58 23',ridge,2)
  if(shape==='arcade')return path('M1 34 9 15 29 6 64 11 70 29 48 41Z',dark)+
    path('M1 34 9 15 43 20 49 41Z',roof)+path('M9 15 29 6 64 11 43 20Z',ridge)+
    line('M11 19 6 31M20 20 17 33M29 22 29 35M38 24 41 36',ridge,2)+
    path('M14 22V13Q24 -3 35 16V25Z',wall,2)+dot(25,16,4,'#e95934',1.5)
  if(shape==='clock')return path('M0 36 13 12 50 8 70 28 47 43Z',dark)+
    path('M1 36 14 12 35 15 47 43Z',roof)+line('M15 15 7 33M31 18 37 37',ridge,2.8)+
    path('M14 39V15L25 4 36 19V41Z',wall)+path('M10 17 25 1 40 20 36 22 25 10 14 21Z',dark,2)+
    dot(25,26,7,'#fff9cc',2)+line('M25 22v5l4 1',ink,1.8)
  return path('M5 39 23 10 46 41V52L5 46Z',wall,2)+
    path('M21 12 44 3 69 30 47 43Z',roof)+
    path('M1 35 22 8 49 39 46 45 22 17 5 40Z',dark)+
    line('M3 34 22 10 46 38M26 11 44 5 65 29',ridge,2.6)+
    line('M37 15l17 19M44 12l16 18',dark,2)+
    (shape==='chalet'?path('M48 17V4L57 5V26Z','#be6744',2)+line('M47 4l11 1',ink,4):'')+
    dot(23,33,5,glass,2)+dot(21,31,1.8,'#cefdff',0)
}
function house(c,variant){
  const {wall,side,shape,roof,dark}=c
  const shop=['arcade','villa'].includes(shape)
  const balcony=['terrace','clock','pavilion'].includes(shape)
  const front=path('M0 0H40V40H0Z',wall)+path('M0 0H40V9H0Z','#974b3538',0)+
    line('M1 38H39',side,3)+place(14,17,1,door)+
    (shop?place(2,18,.87,windowPane(true))+place(30,18,.87,windowPane(false))+place(1,9,1,awning(roof,'#fff8da')):
      place(3,13,.87,windowPane(variant))+place(29,13,.87,windowPane(!variant))+
      (balcony?line('M1 13H39M2 7H38',dark,2.3)+line('M4 7v6M11 7v6M18 7v6M25 7v6M32 7v6',ink,1.5):
        path('M11 17 21 9 32 17Z',roof,2)))+
    (shape==='pavilion'?dot(3,13,4,'#ff5538',1.5)+dot(38,13,4,'#ff5538',1.5):'')
  return path('M5 73L46 79 66 70 73 74 48 86 4 79Z','#613b3359',0)+
    path('M45 36 65 26V70L45 80Z',side)+
    path('M46 37 65 28V42L46 51Z','#86364744',0)+
    line('M51 50V60M59 46V56',ink,5)+line('M51 50V57M59 46V53','#76ccdf',2)+
    '<g transform="matrix(1 .15 0 1 5 34)">'+front+'</g>'+roofOf(c)+
    line('M17 76 33 79M15 79 32 82',cream,2.7)
}
// A landmark hotel replaces all four houses. Its roof, wings and sign read as one building.
function hotel(c,variant){
  const {roof,side,dark,ridge,wall,shape}=c
  const asian=shape==='pavilion',city=shape==='terrace'
  const wingRoof={
    pavilion: path('M-6 -9Q6 -4 14 -19Q24 -5 39 -6L32 7 2 3Z',roof)+line('M-5 -9Q13 4 38 -6',sun,2.6),
    terrace: path('M0 0V-13L12 -20 32 -17V5Z',side)+path('M0 -13 12 -20 32 -17 22 -10Z',roof)+
      line('M5 -7 19 -5M5 -2 19 0',glass,3),
    villa: path('M-1 1V-6Q-1 -20 13 -21Q28 -21 29 -4V5Z',roof)+
      line('M3 -7Q4 -16 12 -17',ridge,3.2),
    chalet: path('M-4 2 13 -17 35 6Z',wall)+line('M-5 2 13 -18 34 5',ink,6)+
      line('M-5 1 13 -19 34 4',roof,3.7)+dot(13,-3,3,glass,1.2),
    gable: path('M-1 2 14 -12 32 6Z',roof)+line('M3 1 14 -9 26 4',ridge,2.4),
    clock: path('M0 0 5 -14 19 -12 33 5Z',roof)+path('M0 0 5 -14 19 -12 15 2Z',dark),
    arcade: path('M2 2V-5Q13 -24 27 -1V8Z',wall)+path('M0 1Q13 -25 29 4',roof)
  }[shape]
  const wing=path('M0 0 32 4V39L0 34Z',side)+path('M0 0 11 -10 43 -6 32 4Z',roof)+
    path('M0 0 32 4V10L0 6Z',dark,2)+
    repeat(2,i=>place(5+i*12,12+2*i,.82,windowPane(!variant)))+line('M3 29l26 4',cream,2)+wingRoof
  const crown=asian?
    path('M-6 9Q7 14 15 1L47 -2Q51 8 64 6L55 18 22 26Z',dark)+
    path('M-6 9Q6 16 21 7Q34 17 56 11L47 22 13 23Z',roof)+line('M-5 9Q16 26 56 11',sun,3):
    city?path('M-1 20V3H9V-5H31V1H43L58 6V20Z',roof)+line('M3 7H37M14 -1H26',ridge,2.5):
    shape==='villa'||shape==='arcade'?
      path('M-3 16Q-2 -3 17 -4 40 -5 45 14L56 20 40 23Z',roof)+
      path('M24 -3Q35 4 34 19H44Q41 -1 24 -3Z',dark,1.5)+
      line('M3 11Q5 2 14 1',ridge,3.2):
      path('M-4 18 5 -3 33 -3 52 5 59 18 41 23Z',dark)+path('M-4 18 6 -3 33 -3 42 23Z',roof)+
      line('M8 0 2 15M31 0 36 17',ridge,2.5)+
      (shape==='clock'?dot(18,6,7,cream)+line('M18 2v5l4 1',ink,1.8):'')
  const flag=line('M18 1V-15',ink,2.6)+path('M18 -15Q27 -19 40 -13L33 -9 38 -5Q24 -10 18 -6Z','#ff5432',1.9)+line('M21 -13l7 1','#ffdb62',1.8)
  const canopy=path('M-2 48 35 53 41 60 30 66 -8 61Z','#a63032')+
    path('M-2 48 36 53 30 61 -8 56Z','#ff5941')+line('M-4 54l36 5','#ffca69',2.2)
  const facade=path('M0 14 40 20V73L0 67Z',wall)+path('M40 20 56 14V65L40 73Z',side)+
    line('M44 24V57M50 22V55',dark,3)+
    repeat(3,i=>place(4+i*12,30+i*1.8,.83,windowPane(i!==+variant)))+
    line('M2 44 37 49',dark,2)+line('M-1 47 38 52',sun,2.6)+
    path('M8 67V57L26 59V70Z',glass,2)+line('M17 60V69',sun,1.9)+
    canopy+path('M8 68 27 71 16 77 -5 73Z','#fc4534',1.6)
  return place(24,40,1,wing)+place(140,40,1,wing,true)+
    place(56,17,1,flag+facade+crown+line('M-3 18 40 24 58 16',ink,5)+
      line('M-3 17 40 23 58 15',sun,2.7)+dot(18,21,10,'#db4134',1.7)+place(18,20,.93,star))+
    place(38,46,.69,star)+place(126,46,.69,star)
}
// Each footprint has its own front step. Paint the rear row first.
const plots=[
  [],[[82,89,.98]],[[107,78,.84],[58,90,.85]],
  [[83,62,.71],[123,83,.65],[49,88,.74]],
  [[61,56,.60],[108,60,.62],[115,88,.64],[56,91,.68]]
]
export function streetscape(lot,level){
  if(lot?.kind!=='lot'||!Number.isInteger(level)||level<1||level>5)return ''
  const c=styles[lot.g]
  if(!c)return ''
  const variant=lot.price%40!==0
  const buildings=level===5?'<g class="hotel">'+hotel(c,variant)+'</g>':
    plots[level].map(([x,y,k],i)=>{
      const flip=Boolean(i%2)!==variant
      return '<g class="house">'+place(x+(flip?35:-35)*k,y-82*k,k,house(c,flip),flip)+'</g>'
    }).join('')
  return ground(lot.g,variant)+buildings+
    place(level===1?25:9,81,.86,flowerBed)+place(level===1?110:128,80,.78,flowerBed)
}

export function model(lot,level){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('viewBox','0 0 164 100')
  svg.setAttribute('class','streetscape')
  svg.setAttribute('aria-hidden','true')
  svg.setAttribute('stroke-linecap','round')
  svg.setAttribute('stroke-linejoin','round')
  svg.innerHTML=streetscape(lot,level)
  return svg
}
