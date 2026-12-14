import {chromium} from 'playwright'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const host='http://127.0.0.1:'+Number(process.env.PORT||JSON.parse(readFileSync('preview.json','utf8')).port)
const dir='output/playwright'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:900}})
page.setDefaultTimeout(10000)
const errors=[],moves=[]
page.on('pageerror',error=>errors.push(error.message))
page.on('response',res=>{if(res.status()>=400)errors.push(res.status()+' '+res.url())})
const f=page.frameLocator('iframe')
const visible=s=>f.locator(s).first().isVisible()
const click=s=>f.locator(s).first().click()
const op=s=>click('[data-op="'+s+'"]')
const turn=f.locator('.toolbar .context strong')
async function plan(){
  if(await visible('.person.lit')){
    await click('.person.lit')
    await click('dialog [data-op^="claim:"]')
    return 'claim'
  }
  const tabs=[0,1,2]
  const offers=[]
  for(const tab of tabs){
    await op('tab:'+tab)
    const items=await f.locator('.market .painting').evaluateAll(cards=>cards.map(c=>({
      op:c.dataset.op,afford:c.classList.contains('afford'),points:Number(c.querySelector('.painting-text span').innerText),
      price:[...c.querySelectorAll('.cost .quantity')].map(n=>[Number(n.firstElementChild.classList[1].slice(1)),Number(n.innerText)])
    })))
    offers.push(...items.map(o=>({...o,tab})))
  }
  const best=offers.filter(x=>x.afford).sort((a,b)=>b.points-a.points)[0]
  if(best){
    await op('tab:'+best.tab)
    await op(best.op)
    await click('dialog [data-op^="pay:"]:enabled')
    return 'purchase'
  }
  const balance=await f.locator('.self .balance').evaluateAll(cells=>cells.map(n=>[
    Number(n.firstElementChild.innerText),Number(n.querySelector('.gain')?.innerText.slice(1)||0)
  ]))
  const bank=await f.locator('.token .stack>b').allTextContents()
  const choices=offers.map(o=>({...o,need:o.price.flatMap(([i,n])=>Array(Math.max(0,n-balance[i][0]-balance[i][1])).fill(i))})).sort((a,b)=>a.need.length-b.need.length||b.points-a.points)
  const take=[]
  const room=10-balance.reduce((n,x)=>n+x[0],0)
  for(const item of choices){
    const counts=[0,0,0,0,0]
    for(const i of item.need){
      counts[i]++
      if(take.length>=Math.min(room,3))break
      if(counts[i]>take.filter(c=>c===i).length&&Number(bank[i])>=counts[i])take.push(i)
    }
  }
  if(!take.length){
    await op('more')
    await op('pass')
    return 'pass'
  }
  for(const i of take)await op('token:'+i)
  await op('take')
  return 'collect'
}
try{
  await page.goto(host+'/')
  for(let i=1;i<=12;i++){
    await turn.filter({hasText:'你的回合'}).waitFor()
    assert.equal(Number(await f.locator('.round b').innerText()),i)
    assert.match(await f.locator('.round small').innerText(),/12/)
    if(i===10)await page.screenshot({path:dir+'/in-play.png',animations:'disabled'})
    moves.push(await plan())
    await turn.filter({hasText:'等待行动'}).waitFor()
  }
  await f.locator('.win').waitFor()
  assert.match(await f.locator('.summary-round').innerText(),/36 次行动/)
  const scores=await f.locator('.summary-row').allInnerTexts()
  assert.equal(scores.length,3)
  for(const row of scores){
    const values=[...row.matchAll(/(\d+) 分/g)].map(m=>Number(m[1]))
    assert.equal(values.length,3)
    assert.equal(values[0]+values[1],values[2])
  }
  assert.ok(moves.includes('purchase')&&moves.includes('collect'))
  await page.screenshot({path:dir+'/scoreboard.png',animations:'disabled'})
  await page.reload()
  await f.locator('.win').waitFor()
  assert.deepEqual(await f.locator('.summary-row').allInnerTexts(),scores)
  assert.deepEqual(errors,[])
  const report={rounds:12,seats:3,actions:36,moves,scores,errors}
  console.log(report)
  writeFileSync(dir+'/full-game.json',JSON.stringify(report,null,2))
}catch(e){await page.screenshot({path:dir+'/full-game-failure.png'});throw e}
finally{await browser.close()}
