import type { Sale, Period, Dashboard, Receipt, Item } from '@expim/shared'
import { Problem } from './fifo.js'
import { margin, totals } from './utils/totals.js'
import { getStock } from './utils/stock.js'

export function dashboard(
  products: Item[],
  marketplaces: Item[],
  ledger: { receipts: Receipt[]; sales: Omit<Sale, 'margin'>[] },
  filter: Period,
): Dashboard {
  const { from = '', to = '9999-12-31', productId, marketplaceId } = filter

  if (from > to) {
    throw new Problem('BAD_PERIOD')
  }

  const atEnd = (row: Receipt) =>
    row.date <= to && (!productId || productId === row.productId)

  const allReceipts = ledger.receipts.filter(atEnd)
  const allSales = ledger.sales.filter(atEnd)
  const sales = allSales
    .filter(
      (row) =>
        row.date >= from &&
        (!marketplaceId || row.marketplaceId === marketplaceId),
    )
    .map((row) => ({ ...row, margin: margin(row.profit, row.revenue) }))

  const receipts = allReceipts.filter((row) => row.date >= from)
  const groups = (items: Item[], key: 'productId' | 'marketplaceId') =>
    items
      .filter((item) => sales.some((row) => row[key] === item.id))
      .map((item) => ({
        ...item,
        ...totals(sales.filter((row) => row[key] === item.id)),
      }))

  const daily = Array.from(new Set(sales.map((row) => row.date)), (date) => ({
    date,
    ...totals(sales.filter((row) => row.date === date)),
  }))

  // Остаток общий для площадок, на конец периода, включая операции до начала фильтра.
  const stockProducts = products.filter(
    (item) => !productId || item.id === productId,
  )

  return {
    products,
    marketplaces,
    sales,
    receipts,
    ...getStock(stockProducts, allReceipts, allSales),
    totals: totals(sales),
    byProduct: groups(products, 'productId'),
    byMarketplace: groups(marketplaces, 'marketplaceId'),
    daily,
  }
}
