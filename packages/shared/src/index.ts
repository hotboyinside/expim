export type Item = { id: number; name: string }
export type Period = {
  from?: string
  to?: string
  productId?: number
  marketplaceId?: number
}
export type ReceiptInput = {
  date: string
  quantity: number
  price: number
  productId: number
}
export type Receipt = ReceiptInput & { id: number }
export type Fees = {
  commission: number
  logistics: number
  advertising: number
}
export type SaleInput = ReceiptInput & Fees & { marketplaceId: number }
export type Totals = Fees & {
  revenue: number
  cost: number
  expenses: number
  profit: number
  margin: number | null
}
export type Sale = SaleInput & Totals & { id: number }
export type Allocation = {
  receiptId: number
  quantity: number
  price: number
  date: string
}
export type SaleDetail = Sale & { allocations: Allocation[] }
export type Stock = Item & { quantity: number; value: number; lots: Receipt[] }
export type Group = Item & Totals
export type Dashboard = {
  totals: Totals
  byProduct: Group[]
  byMarketplace: Group[]
  daily: (Totals & { date: string })[]
  stock: Stock[]
  stockValue: number
  stockQuantity: number
  sales: Sale[]
  receipts: Receipt[]
  products: Item[]
  marketplaces: Item[]
}
