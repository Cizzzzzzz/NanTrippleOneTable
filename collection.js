import {randomInt} from 'node:crypto'
import {catalogue,portraits,rotate} from './catalogue.js'
export {scenes,portraits} from './catalogue.js'

function shuffle(xs){
  for(let i=xs.length-1;i>0;--i){
    const j=randomInt(i+1)
    ;[xs[i],xs[j]]=[xs[j],xs[i]]
  }
  return xs
}

export function packs(){
  return catalogue().map(cards=>{
    shuffle(cards)
    // Keep an entry-level offer at the end of the opening display.
    const [first]=cards.splice(cards.findIndex(c=>c.points===1),1)
    cards.push(first)
    return cards
  })
}
export function commissions(){
  return shuffle([...portraits]).slice(0,3).map(([art,name],i)=>({
    art,name,points:2,need:rotate([[2,1,0,0,0],[0,0,1,1,1],[0,2,0,0,1]][i],randomInt(5))
  }))
}
