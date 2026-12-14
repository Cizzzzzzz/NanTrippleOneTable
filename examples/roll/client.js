// 静态包的这两个 URL 由平台提供。外部网站需自行打包 SDK，并从可信配置取得 host。
import { connect } from '/sdk/client.js'
import host from '/config.js'
const roll = document.querySelector('#roll'),
  finish = document.querySelector('#finish')
const out = document.querySelector('output')
let current,
  writing = false
const sdk = connect({
  host,
  onView(view) {
    current = view
    const score = view.data.rolls[0]?.value
    document.querySelector('strong').textContent = score ?? '?'
    document.querySelector('span').textContent =
      view.me.name + ' · ' + (view.status === 'active' ? '游戏中' : '已结束')
    roll.disabled = finish.disabled = !view.canAct || writing
  },
})
sdk.connected
  .then(async () => {
    const view = await sdk.refresh()
    if (view.me.seat === null) return
    const last = await sdk.read('last')
    if (last.data) out.textContent = '上次记录 ' + last.data.value
  })
  .catch((e) => {
    out.textContent = e.message
  })
async function play(action) {
  if (!current.canAct || writing) return
  const id = crypto.randomUUID()
  writing = roll.disabled = finish.disabled = true
  try {
    const receipt = await sdk.act(action, current.window, id).catch(async (e) => {
      if (!['NETWORK', 'TIMEOUT'].includes(e.code)) throw e
      return sdk.receipt(id)
    })
    const view = await sdk.refresh()
    if (!receipt.finished && view.window === receipt.window && view.data.rolls[0]?.seat === view.me.seat) {
      const prior = await sdk.read('last')
      const saved = await sdk.write('last', prior.revision, { value: view.data.rolls[0].value })
      out.textContent = '已保存 ' + saved.data.value
    }
  } catch (e) {
    out.textContent = e.message
  } finally {
    writing = false
    await sdk.refresh().catch(() => {})
  }
}
roll.onclick = () => play({ type: 'roll', sides: 20 })
finish.onclick = () => play({ type: 'finish' })
