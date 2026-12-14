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
import {playTurn} from './turn.mjs'
const turn=f.locator('.toolbar .context strong')
try{
  await page.goto(host+'/')
  await turn.waitFor()
  for(let i=0;i<65;i++){
    const prepared=f.locator('.toolbar .context strong').filter({hasText:/你的回合|选择来访人物|本桌已结算/})
    await prepared.waitFor()
    if((await turn.innerText()).includes('结算'))break
    if(i===6)await page.screenshot({path:dir+'/in-play.png',animations:'disabled'})
    const action=await playTurn(page)
    moves.push(action)
    await turn.filter({hasText:/等待行动|选择来访人物|本桌已结算/}).waitFor()
    if(action==='purchase'){
      const bonuses=await f.locator('.self .balance b').allTextContents()
      assert.equal(bonuses.length,6)
      assert.equal(bonuses[5],'')
      assert.ok(bonuses.every(s=>s===''||/^\+[1-9]\d*$/.test(s)))
      assert.equal(bonuses.reduce((sum,s)=>sum+Number(s),0),moves.filter(m=>m==='purchase').length)
    }
  }
  await f.locator('.win').waitFor()
  const summary=await f.locator('.summary-round').innerText()
  const [actions,rounds]=summary.match(/\d+/g).map(Number)
  assert.equal(actions,rounds*3)
  const scores=await f.locator('.summary-row').allInnerTexts()
  assert.equal(scores.length,3)
  assert.ok(Number((await f.locator('.summary-row strong').first().innerText()).match(/\d+/)[0])>=15)
  for(const row of scores){
    const values=[...row.matchAll(/(\d+) 分/g)].map(m=>Number(m[1]))
    assert.equal(values[0]+values[1],values[2])
  }
  assert.ok(moves.includes('purchase')&&moves.includes('collect'))
  await page.screenshot({path:dir+'/scoreboard.png',animations:'disabled'})
  await page.reload()
  await f.locator('.win').waitFor()
  assert.deepEqual(await f.locator('.summary-row').allInnerTexts(),scores)
  await f.locator('dialog [data-op=back]').click()
  await page.locator('#resume').waitFor()
  assert.deepEqual(errors,[])
  const report={rounds,seats:3,actions,moves,scores,errors}
  console.log(report)
  writeFileSync(dir+'/full-game.json',JSON.stringify(report,null,2))
}catch(e){await page.screenshot({path:dir+'/full-game-failure.png'});throw e}
finally{await browser.close()}
