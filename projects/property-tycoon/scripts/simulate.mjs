// Stress the real reducer without forcing dice outcomes or modifying game state.
// Seats cooperate on completing districts to exercise building and debt paths.
import assert from 'node:assert/strict'
import driver from '../rules.js'
import {activeSeat,living,player,stock,cards,board,JAIL,groups} from '../table.js'
import {plan} from './agent.mjs'
const times=Number(process.argv[2]||10)
const actionsSeen=new Map()
const fullDeck=cards.map((_,i)=>i)
function checkState(s){
  const ids=Object.values(s.deck).flat().concat(s.players.flatMap(p=>p.passes))
  if(s.card!==null)ids.push(s.card)
  assert.deepEqual(ids.sort((a,b)=>a-b),fullDeck)
  for(const [deck,stack]of Object.entries(s.deck))assert.ok(stack.every(i=>cards[i].deck===deck))
  assert.ok(s.players.every(p=>p.passes.every(i=>cards[i].pass)&&(!p.out||!p.passes.length)))
  assert.ok(s.players.every(p=>p.jail===null||p.at===JAIL))
  assert.ok(!player(s,activeSeat(s)).out)
  assert.equal(s.phase==='card',s.card!==null)
  assert.equal(s.phase==='rent',!!s.claim)
  assert.ok(s.doubles>=0&&s.doubles<=2)
  for(const group of groups){
    const lots=group.map(i=>s.lands[i])
    if(!lots.some(l=>l.level))continue
    assert.equal(board[group[0]].kind,'lot')
    assert.ok(lots.every(l=>!l.mortgaged&&l.owner&&l.owner===lots[0].owner))
    const levels=lots.map(l=>l.level)
    assert.ok(Math.max(...levels)-Math.min(...levels)<=1)
  }
}
let total=0
for(let n=2;n<=6;n++){
  let longest=0,finished=0,actions=0,extended=0
  const seats=[1,3,5,7,9,11].slice(0,n)
  for(let k=0;k<times;k++){
    const s=driver.setup({seats})
    while(!s.winner&&s.serial<16000){
      if(s.serial===3200)extended++
      const a=driver.action.parse(plan(s))
      actionsSeen.set(a.type,(actionsSeen.get(a.type)??0)+1)
      const out=driver.reduce(s,{seat:activeSeat(s),action:a})
      checkState(s)
      assert.ok(s.players.every(p=>Number.isSafeInteger(p.cash)&&p.cash>=0))
      assert.ok(s.lands.every(l=>!l.owner||!player(s,l.owner).out))
      const inventory=stock(s)
      assert.ok(inventory.houses>=0&&inventory.hotels>=0)
      if(s.serial%40===0||s.winner)driver.view.parse(driver.project(s,null))
      if(s.winner){
        assert.equal(living(s).length,1)
        assert.deepEqual(out.scores,seats.map(id=>Number(id===s.winner)))
        finished++
      }
    }
    actions+=s.serial
    longest=Math.max(longest,s.turns)
  }
  total+=finished
  console.log({seats:n,finished,times,longest,actions,extended})
}
console.log(Object.fromEntries(actionsSeen))
console.log('finished',total,'of',times*5)
assert.equal(total,times*5,'Some simulations did not settle within the test budget')
