import type { Item, Receipt } from '@expim/shared'
import { allocate, Problem, type Movement } from '../fifo.js'

export function getStock(
  products: Item[],
  receipts: Receipt[],
  sales: (Movement & { productId: number })[],
) {
  const stock = products.map((item) => {
    const batches = receipts.filter((row) => row.productId === item.id)
    const { lots } = allocate(
      batches,
      sales.filter((row) => row.productId === item.id),
    )

    return {
      ...item,
      lots,
      quantity: lots.reduce((n, row) => n + row.quantity, 0),
      value: lots.reduce((n, row) => n + row.quantity * row.price, 0),
    }
  })

  const stockValue = stock.reduce((n, row) => n + row.value, 0)

  if (!Number.isSafeInteger(stockValue)) {
    throw new Problem('AMOUNT_OVERFLOW', 422)
  }

  const stockQuantity = stock.reduce((n, row) => n + row.quantity, 0)

  return { stock, stockQuantity, stockValue }
}
