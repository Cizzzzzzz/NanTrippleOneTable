import { platform } from '../server/app.js'
import { samples } from '../tools/samples.js'
const app = platform({
  path: process.env.NAN_DB || 'output/playwright/preview-v2.sqlite',
  port: 14310,
  gamePort: 14311,
})
const errors = samples(app.db)
if (errors.length) throw Error(JSON.stringify(errors))
await app.start()
console.log(app.origin)
process.once('SIGINT', async () => {
  await app.close()
  process.exit(0)
})
