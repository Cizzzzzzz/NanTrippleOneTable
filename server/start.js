import { platform } from './app.js'
const app = platform({
  port: Number(process.env.PORT || 4310),
  gamePort: Number(process.env.GAME_PORT || 4311),
  origin: process.env.NAN_ORIGIN,
  gameOrigin: process.env.NAN_GAME_ORIGIN,
})
try {
  await app.start()
  console.log('NanTrippleOne · ' + app.origin + '  |  games ' + app.gameOrigin)
} catch (e) {
  await app.close()
  throw e
}
for (const sig of ['SIGINT', 'SIGTERM'])
  process.once(sig, async () => {
    await app.close()
    process.exit(0)
  })
