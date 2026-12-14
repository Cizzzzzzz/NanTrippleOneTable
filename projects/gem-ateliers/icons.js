import {readFileSync} from 'node:fs'
export function symbols(){
  const names='gem crown landmark scroll-text wallet-cards diamond layers book-open scroll settings-2 history volume-2 volume-x log-out arrow-left arrow-right bookmark eye chevron-right chevron-left check x plus minus refresh-cw circle-help coins users trophy hand-coins lock-keyhole hand grab rotate-ccw badge-check flag scale info'.split(' ')
  return names.map(n=>{
    const raw=readFileSync('node_modules/lucide-static/icons/'+n+'.svg','utf8')
    return '<symbol id="ico-'+n+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+raw.slice(raw.indexOf('>',raw.indexOf('<svg'))+1,raw.indexOf('</svg>'))+'</symbol>'
  }).join('')
}
