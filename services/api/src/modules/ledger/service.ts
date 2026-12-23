import type { Period, ReceiptInput, SaleInput } from '@expim/shared'
import { sql, type Database, type Session } from '../../database.js'
import * as repo from './repository.js'
import { allocate, Problem } from './fifo.js'
import { dashboard } from './report.js'

async function rebuild(db: Session, id: number) {
  const { receipts, sales } = await repo.movements(db, id)
  await repo.replaceAllocations(db, id, allocate(receipts, sales).allocations)
}

export function setup(database: Database) {
  return database.transaction(async (db) => {
    await db.script(sql('migrations/001.sql'))

    if (!(await repo.products(db)).length) {
      await db.script(sql('seed.sql'))

      for (const product of await repo.products(db)) {
        await rebuild(db, product.id)
      }
    }
  })
}

export async function report(db: Session, filter: Period = {}) {
  return dashboard(
    await repo.products(db),
    await repo.marketplaces(db),
    await repo.readLedger(db),
    filter,
  )
}

export async function saleDetail(db: Session, id: number) {
  const sale = (await report(db)).sales.find((row) => row.id === id)

  if (!sale) {
    throw new Problem('SALE_NOT_FOUND', 404)
  }

  return { ...sale, allocations: await repo.details(db, id) }
}

export function create(database: Database, data: ReceiptInput | SaleInput) {
  return database.transaction(async (db) => {
    await repo.lockProduct(db, data.productId)
    const id = await repo.insert(db, data)
    await rebuild(db, data.productId)

    if ('marketplaceId' in data) {
      return saleDetail(db, id)
    }

    await report(db)

    return { id, ...data }
  })
}
