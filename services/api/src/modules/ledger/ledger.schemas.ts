const date = { type: 'string', format: 'date', pattern: '^[1-9][0-9]{3}-' }
const id = { type: 'integer', minimum: 1, maximum: 2147483647 }
const price = { type: 'integer', minimum: 0, maximum: 1000000000 }
const receipt = {
  date,
  productId: id,
  quantity: { type: 'integer', minimum: 1, maximum: 100000 },
  price,
}

const sale = {
  ...receipt,
  marketplaceId: id,
  commission: price,
  logistics: price,
  advertising: price,
}

function body(properties: typeof receipt) {
  return {
    type: 'object',
    properties,
    required: Object.keys(properties),
    additionalProperties: false,
  }
}

export const receiptSchema = body(receipt)
export const saleSchema = body(sale)
export const querystring = {
  type: 'object',
  properties: { from: date, to: date, productId: id, marketplaceId: id },
  additionalProperties: false,
}
export const params = { type: 'object', properties: { id }, required: ['id'] }
