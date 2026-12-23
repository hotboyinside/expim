import type { Item } from '@expim/shared'
export const money = (value: number) =>
  (value / 100).toLocaleString('ru-RU', {
    minimumFractionDigits: value % 100 ? 2 : 0,
  }) + ' ₽'
export const percent = (value: number | null) =>
  value === null
    ? '—'
    : value.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + '%'
export const date = (iso: string) => iso.split('-').reverse().join('.')
export const nameOf = (items: Item[], id: number) =>
  items.find((row) => row.id === id)?.name ?? '—'
