import {readFileSync,writeFileSync} from 'node:fs'
const folder='node_modules/@tabler/icons/'
const files='anchor ripple plant-2 diamond nut hammer skull steering-wheel shield-check box volume volume-off history coins arrow-left book-2 compass ship receipt x crown sun fish sailboat lifebuoy users dice plus minus arrow-right clipboard coin check user arrow-up wind leaf trending-up user-circle arrows-right-left medal map feather moon flame clover flower star paw cat dog planet home eye gavel qrcode copy robot login moneybag teapot chess certificate-2 flag-3 wallet help-circle'.split(' ')
const icons=Object.fromEntries(files.map(key=>[key,readFileSync(folder+'icons/outline/'+key+'.svg','utf8').replace(/\s+/g,' ').replace('<svg ','<svg aria-hidden="true" ')]))
for(const key of ['dice-1','dice-2','dice-3','droplet','leaf','diamond','star','flag-3','skull']){
 icons[key+'-solid']=readFileSync(folder+'icons/filled/'+key+'.svg','utf8').replace(/\s+/g,' ').replace('<svg ','<svg aria-hidden="true" ')
}
writeFileSync('icons.js','/*! '+readFileSync(folder+'LICENSE','utf8')+'*/\nexport default '+JSON.stringify(icons)+'\n')
