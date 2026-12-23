import type { Dashboard, Sale, Totals } from '@expim/shared'
import { metrics } from '../constants/report'
import { money, percent } from './format'

export type SalesPanel = { title: string; rows: Sale[]; totals: Totals }

export function getCards(data: Dashboard) {
  const values = {
    revenue: money(data.totals.revenue),
    profit: money(data.totals.profit),
    margin: percent(data.totals.margin),
    stockValue: money(data.stockValue),
  }

  return metrics.map((metric) => ({ ...metric, value: values[metric.key] }))
}

export function selectSales<K extends 'date' | 'productId' | 'marketplaceId'>(
  sales: Sale[],
  key: K,
  value: Sale[K],
) {
  return sales.filter((sale) => sale[key] === value)
}
