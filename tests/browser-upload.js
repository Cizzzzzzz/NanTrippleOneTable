async (page) => {
  const base = new URL(page.url()).origin
  if (base !== 'http://127.0.0.1:14310') throw Error('Use test instance')
  await page.goto(base)
  const click = (name) => page.getByRole('button', { name, exact: true }).click()
  await click('开发者')
  const id = Date.now().toString(36)
  if (await page.locator('dialog').count()) {
    await click('还没有账号？立即注册')
    await page.locator('[name=login]').fill('dev' + id)
    await page.locator('[name=name]').fill('Developer')
    await page.locator('[name=password]').fill('sample-' + id)
    await click('注册并登录')
  }
  await click('静态包')
  const obj = {
    id: 'single-roll',
    version: '1.0.0',
    name: '星辰骰',
    genre: '跑团工具',
    description: '掷一次二十面骰，记录上一次结果。',
  }
  for (const [k, v] of Object.entries(obj)) await page.locator('[name=' + k + ']').fill(v)
  await page.locator('select[name=driver]').selectOption('dice-v1')
  await page
    .locator('[type=file]')
    .setInputFiles(['index.html', 'client.js', 'game.css'].map((x) => 'examples/roll/' + x))
  await click('提交审核')
  await page.getByText('待审核').first().waitFor({ timeout: 3500 })
  return 'pending'
}
