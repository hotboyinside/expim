import type { Sale, Totals } from '@expim/shared'
import { Problem } from '../fifo.js'

function sum(rows: Sale[], key: Exclude<keyof Totals, 'margin'>) {
  const value = rows.reduce((total, row) => total + row[key], 0)

  if (!Number.isSafeInteger(value)) {
    throw new Problem('AMOUNT_OVERFLOW', 422)
  }

  return value
}

export function margin(profit: number, revenue: number) {
  return revenue ? (100 * profit) / revenue : null
}

export function totals(rows: Sale[]): Totals {
  const revenue = sum(rows, 'revenue')
  const profit = sum(rows, 'profit')

  return {
    revenue,
    profit,
    cost: sum(rows, 'cost'),
    expenses: sum(rows, 'expenses'),
    commission: sum(rows, 'commission'),
    logistics: sum(rows, 'logistics'),
    advertising: sum(rows, 'advertising'),
    margin: margin(profit, revenue),
  }
}
