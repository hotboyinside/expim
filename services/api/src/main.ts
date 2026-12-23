import { buildApp } from './app.js'
import { postgres } from './database.js'
import { setup } from './modules/ledger/service.js'
const isDemo = process.env.EXPIM_DEMO === '1'
const db = isDemo ? (await import('./demo.js')).demo('demo.sqlite') : postgres()

if (isDemo) {
  await setup(db)
}

const app = buildApp(db)
console.log(await app.listen({ port: 3001, host: '127.0.0.1' }))

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => void app.close())
}
