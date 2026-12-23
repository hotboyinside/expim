import type { Dashboard, Fees, Totals } from '@expim/shared'

export function getChartAxis(daily: Dashboard['daily']) {
  const max = Math.max(1, ...daily.map((day) => day.revenue))
  const min = Math.min(0, ...daily.map((day) => day.profit))
  const unit = 10 ** Math.floor(Math.log10((max - min) / 3))
  const step = Math.ceil((max - min) / 3 / unit) * unit
  const bottom = Math.floor(min / step) * step
  const top = Math.ceil(max / step) * step
  const scale = (value: number) => (100 * value) / (top - bottom) + '%'
  const ticks = Array.from(
    { length: Math.round((top - bottom) / step) + 1 },
    (_, i) => top - i * step,
  )

  return { ticks, scale, bottom }
}

export function getExpenseChart(totals: Totals) {
  const share = (key: keyof Fees) =>
    totals.expenses ? (100 * totals[key]) / totals.expenses : 0

  const commissionEnd = share('commission')
  const logisticsEnd = commissionEnd + share('logistics')

  return { share, commissionEnd, logisticsEnd }
}
