export const apiRoutes = {
  dashboard: '/api/analytics/dashboard',
  sale: (id: number) => '/api/sales/' + encodeURIComponent(id),
  sales: '/api/sales',
  receipts: '/api/receipts',
}
export const apiErrors: Record<string, string> = {
  INVALID_REQUEST: 'Проверьте дату, количество и суммы.',
  BAD_PERIOD: 'Начало периода позже окончания.',
  INSUFFICIENT_STOCK:
    'Недостаточно товара на дату продажи или для последующих продаж.',
  UNKNOWN_LISTING: 'Товар не привязан к этой площадке.',
  AMOUNT_OVERFLOW: 'Слишком большая сумма.',
}
