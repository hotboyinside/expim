import { saleInput, backdatedReceipt } from '../constants/operations'
import { beforeEach, expect, test } from 'vitest'
import { buildApp } from '../../services/api/src/app'
import { postgres } from '../../services/api/src/database'
import { demo } from '../../services/api/src/demo'
import { setup } from '../../services/api/src/modules/ledger/service'

let app: ReturnType<typeof buildApp>
beforeEach(async () => {
  const url = process.env.TEST_DATABASE_URL
  let db

  if (url) {
    const admin = postgres(url)
    const schema = 'expim_test_' + crypto.randomUUID().replaceAll('-', '')

    try {
      await admin.transaction((session) =>
        session.script('CREATE SCHEMA ' + schema),
      )
    } catch (error) {
      await admin.close()
      throw error
    }

    const scoped = new URL(url)
    scoped.searchParams.set('options', '-c search_path=' + schema)
    const isolated = postgres(scoped.toString())
    db = {
      transaction: isolated.transaction,
      async close() {
        await isolated.close()

        try {
          await admin.transaction((session) =>
            session.script('DROP SCHEMA ' + schema + ' CASCADE'),
          )
        } finally {
          await admin.close()
        }
      },
    }
  } else {
    db = demo()
  }

  app = buildApp(db)

  try {
    await setup(db)
    await setup(db)
  } catch (error) {
    await app.close()
    throw error
  }

  return () => app.close()
})

async function report(query = '') {
  const response = await app.inject('/api/analytics/dashboard' + query)
  expect(response.statusCode).toBe(200)

  return response.json()
}

const sell = () =>
  app.inject({ method: 'POST', url: '/api/sales', payload: saleInput })

test('отчёт EXPIM и детализация двух партий при трёх расходах', async () => {
  const data = await report()
  expect(data.totals).toMatchObject({
    revenue: 690000,
    cost: 400000,
    profit: 161000,
    expenses: 129000,
    commission: 69000,
    logistics: 27000,
    advertising: 33000,
  })
  expect(data.totals.margin).toBeCloseTo(23.33)
  expect(data.stockValue).toBe(280000)
  expect(data.byProduct[0].profit).toBe(85000)
  expect(data.byMarketplace[0].profit).toBe(141000)
  expect((await app.inject('/api/sales/1')).json().allocations).toHaveLength(2)
})
test('поступление задним числом пересчитывает FIFO и остатки', async () => {
  const response = await app.inject({
    method: 'POST',
    url: '/api/receipts',
    payload: backdatedReceipt,
  })

  expect(response.statusCode).toBe(201)
  const data = await report()
  expect(data.sales[0].cost).toBe(130000)
  expect(data.totals.cost).toBe(350000)
  expect(data.totals.profit).toBe(211000)
  expect(data.stockValue).toBe(380000)
})
test('фильтр учитывает предыдущие списания и исключает будущие', async () => {
  const data = await report('?from=2026-12-06&to=2026-12-06')
  expect(data.totals.cost).toBe(100000)
  expect(data.totals.profit).toBe(20000)
  expect(data.stockValue).toBe(400000)
  expect((await report('?to=2026-11-30')).totals.margin).toBeNull()
})
test('при двух запросах на последнюю единицу сохраняется ровно одна продажа', async () => {
  const responses = await Promise.all([sell(), sell()])
  expect(responses.map((r) => r.statusCode).sort()).toEqual([201, 409])
  const data = await report()
  expect(data.sales).toHaveLength(4)
  expect(data.stockValue).toBe(180000)
  expect(data.totals.profit).toBe(210450)
})
test('проверяет даты, числа и остатки на дату продажи', async () => {
  for (const [changes, status] of [
    [{ date: '2026-02-30' }, 400],
    [{ quantity: '1' }, 400],
    [{ quantity: 0 }, 400],
    [{ date: '2026-11-30' }, 409],
    [{ productId: 99 }, 404],
  ] as const) {
    const response = await app.inject({
      method: 'POST',
      url: '/api/sales',
      payload: { ...saleInput, ...changes },
    })

    expect(response.statusCode).toBe(status)
  }

  expect((await report()).sales).toHaveLength(3)
})
