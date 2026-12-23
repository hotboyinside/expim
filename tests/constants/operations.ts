export const saleInput = {
  productId: 1,
  date: '2026-12-08',
  quantity: 1,
  price: 150000,
  marketplaceId: 2,
  commission: 100,
  advertising: 50,
  logistics: 400,
} as const

export const backdatedReceipt = {
  productId: 1,
  date: '2026-12-02',
  quantity: 1,
  price: 50000,
} as const
