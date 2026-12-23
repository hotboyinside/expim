import type { FastifyPluginAsync } from 'fastify'
import type { Period, ReceiptInput, SaleInput } from '@expim/shared'
import type { Database } from '../database.js'
import { create, report, saleDetail } from '../modules/ledger/service.js'
import {
  params,
  querystring,
  receiptSchema,
  saleSchema,
} from '../modules/ledger/ledger.schemas.js'
export const ledger: FastifyPluginAsync<{ database: Database }> = async (
  app,
  { database },
) => {
  app.get('/health', async () =>
    database.transaction(async (db) => {
      await db.rows('SELECT 1')

      return { ok: true }
    }, true),
  )
  const resources = [
    'products',
    'marketplaces',
    'inventory',
    'sales',
    'receipts',
    'analytics/dashboard',
  ] as const

  for (const key of resources) {
    app.route<{ Querystring: Period }>({
      method: 'GET',
      url: '/' + key,
      schema: { querystring },
      handler: (request) =>
        database.transaction(async (db) => {
          const data = await report(db, request.query)

          if (key === 'analytics/dashboard') {
            return data
          }

          return data[key === 'inventory' ? 'stock' : key]
        }, true),
    })
  }

  app.route<{ Params: { id: number } }>({
    method: 'GET',
    url: '/sales/:id',
    schema: { params },
    handler: (request) =>
      database.transaction((db) => saleDetail(db, request.params.id), true),
  })

  for (const [url, body] of [
    ['/receipts', receiptSchema],
    ['/sales', saleSchema],
  ] as const) {
    app.route<{ Body: ReceiptInput | SaleInput }>({
      method: 'POST',
      url,
      schema: { body },
      handler: async (request, reply) => {
        const result = await create(database, request.body)

        return reply.code(201).send(result)
      },
    })
  }
}
