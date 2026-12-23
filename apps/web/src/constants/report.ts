import type { Fees } from '@expim/shared'

export const allTime = { from: '', to: '' }
export const minDate = '1000-01-01'
export const maxDate = '9999-12-31'

export const fees = {
  commission: 'Комиссия',
  logistics: 'Логистика',
  advertising: 'Реклама',
} satisfies Record<keyof Fees, string>

export const feeKeys = Object.keys(fees) as (keyof Fees)[]

export const metrics = [
  { key: 'revenue', title: 'Выручка', icon: 'cash' },
  { key: 'profit', title: 'Прибыль', icon: 'sales' },
  { key: 'margin', title: 'Маржинальность', icon: 'margin' },
  { key: 'stockValue', title: 'Стоимость остатков', icon: 'stock' },
] as const

export const financialColumns = [
  'Выручка',
  'Себестоимость',
  'Расходы',
  'Прибыль',
  'Маржа',
]
export const salesColumns = [
  'Дата',
  'Товар',
  'Площадка',
  'Шт.',
  'Цена',
  ...financialColumns,
]
export const receiptColumns = [
  'Дата',
  'Товар',
  'Количество',
  'Цена закупки',
  'Сумма',
]
export const stockColumns = [
  'Дата партии',
  'Остаток, шт.',
  'Цена закупки',
  'Стоимость',
]
