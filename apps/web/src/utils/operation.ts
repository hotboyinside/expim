import type { ReceiptInput, SaleInput } from '@expim/shared'

export function readOperation(
  form: FormData,
  isSale: boolean,
): ReceiptInput | SaleInput {
  const cents = (key: string) => Math.round(Number(form.get(key)) * 100)
  const input = {
    date: String(form.get('date')),
    productId: Number(form.get('productId')),
    price: cents('price'),
    quantity: Number(form.get('quantity')),
  }

  if (!isSale) {
    return input
  }

  return {
    ...input,
    marketplaceId: Number(form.get('marketplaceId')),
    commission: cents('commission'),
    logistics: cents('logistics'),
    advertising: cents('advertising'),
  }
}
