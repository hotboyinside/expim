import { expect, test } from 'vitest'
import { readOperation } from '../../apps/web/src/utils/operation'
import { saleInput } from '../constants/operations'

test('форма переводит рубли в копейки и исключает поля продажи из поступления', () => {
  const form = new FormData()
  form.set('date', saleInput.date)
  form.set('productId', '1')
  form.set('quantity', '1')
  form.set('price', '1500')
  form.set('marketplaceId', '2')
  form.set('commission', '1')
  form.set('logistics', '4')
  form.set('advertising', '0.50')

  expect(readOperation(form, true)).toEqual(saleInput)
  expect(readOperation(form, false)).toEqual({
    date: saleInput.date,
    productId: 1,
    quantity: 1,
    price: 150000,
  })
})
