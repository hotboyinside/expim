export const pages = {
  overview: 'Обзор',
  sales: 'Продажи',
  receipts: 'Поступления',
  stock: 'Остатки',
} as const

export type Page = keyof typeof pages
export const pageKeys = Object.keys(pages) as Page[]
