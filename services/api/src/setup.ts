import { postgres } from './database.js'
import { setup } from './modules/ledger/service.js'
const db = postgres()

try {
  await setup(db)
} finally {
  await db.close()
}
