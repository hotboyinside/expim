import { expect, test } from 'vitest'
import { allocate } from '../../services/api/src/modules/ledger/fifo'
test('FIFO списывает раннюю партию и часть следующей', () => {
  const receipts = [
    { id: 2, date: '2026-12-03', quantity: 3, price: 100000 },
    { id: 1, date: '2026-12-01', quantity: 1, price: 80000 },
  ]

  const result = allocate(receipts, [
    { id: 1, date: '2026-12-05', quantity: 2 },
  ])

  expect(result.allocations).toEqual([
    { receiptId: 1, saleId: 1, quantity: 1 },
    { receiptId: 2, saleId: 1, quantity: 1 },
  ])
  expect(result.lots).toEqual([{ ...receipts[0], quantity: 2 }])
  expect(receipts[0]?.quantity).toBe(3)
})
