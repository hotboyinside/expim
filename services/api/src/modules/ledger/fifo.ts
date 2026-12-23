import type { Receipt } from '@expim/shared'
export class Problem extends Error {
  constructor(
    public code: string,
    public status = 400,
  ) {
    super(code)
  }
}

export type Movement = Pick<Receipt, 'date' | 'id' | 'quantity'>
const byDate = (a: Movement, b: Movement) =>
  a.date.localeCompare(b.date) || a.id - b.id

export function allocate<T extends Movement>(receipts: T[], sales: Movement[]) {
  const lots = receipts.map((row) => ({ ...row })).sort(byDate)
  const allocations: { saleId: number; receiptId: number; quantity: number }[] =
    []

  let head = 0

  for (const sale of [...sales].sort(byDate)) {
    let left = sale.quantity

    while (left > 0) {
      const lot = lots[head]

      if (!lot || lot.date > sale.date) {
        throw new Problem('INSUFFICIENT_STOCK', 409)
      }

      const quantity = Math.min(left, lot.quantity)
      allocations.push({ saleId: sale.id, receiptId: lot.id, quantity })
      left -= quantity
      lot.quantity -= quantity

      if (!lot.quantity) {
        head++
      }
    }
  }

  return { allocations, lots: lots.slice(head) }
}
