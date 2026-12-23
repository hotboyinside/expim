import type {
  Item,
  Receipt,
  Sale,
  SaleInput,
  ReceiptInput,
} from '@expim/shared'
import { sql, type Session } from '../../database.js'
import { Problem, type Movement } from './fifo.js'

const report = sql('queries/report.sql')
export const products = (db: Session) =>
  db.rows<Item>('SELECT * FROM products ORDER BY id')
export const marketplaces = (db: Session) =>
  db.rows<Item>('SELECT * FROM marketplaces ORDER BY id')
export async function readLedger(db: Session) {
  const receipts = await db.rows<Receipt>(
    'SELECT id,product_id AS "productId",CAST(date AS text) AS date,quantity,price FROM receipts ORDER BY date,id',
  )

  const sales = await db.rows<Omit<Sale, 'margin'>>(report)

  return { receipts, sales }
}

export async function lockProduct(db: Session, id: number) {
  const rows = await db.rows('SELECT id FROM products WHERE id=$1 FOR UPDATE', [
    id,
  ])

  if (!rows.length) {
    throw new Problem('UNKNOWN_PRODUCT', 404)
  }
}

export async function movements(db: Session, id: number) {
  const receipts = await db.rows<Movement>(
    'SELECT id,CAST(date AS text) AS date,quantity FROM receipts WHERE product_id=$1',
    [id],
  )

  const sales = await db.rows<Movement>(
    'SELECT s.id,CAST(s.date AS text) AS date,s.quantity FROM sales s JOIN marketplace_products m ON m.id=s.listing_id WHERE m.product_id=$1',
    [id],
  )

  return { receipts, sales }
}

export async function insert(db: Session, data: ReceiptInput | SaleInput) {
  const { productId, date, quantity, price } = data

  if (!('marketplaceId' in data)) {
    const [receipt] = await db.rows<{ id: number }>(
      'INSERT INTO receipts(product_id,date,quantity,price) VALUES ($1,$2,$3,$4) RETURNING id',
      [productId, date, quantity, price],
    )

    return receipt!.id
  }

  const [sale] = await db.rows<{ id: number }>(
    `INSERT INTO sales(date,quantity,price,listing_id)
 SELECT $1,$2,$3,id FROM marketplace_products WHERE product_id=$4 AND marketplace_id=$5 RETURNING id`,
    [date, quantity, price, productId, data.marketplaceId],
  )

  if (!sale) {
    throw new Problem('UNKNOWN_LISTING', 404)
  }

  await db.rows(
    `INSERT INTO expenses(sale_id,kind,amount) VALUES
 ($1,'commission',$2),($3,'logistics',$4),($5,'advertising',$6)`,
    [
      sale.id,
      data.commission,
      sale.id,
      data.logistics,
      sale.id,
      data.advertising,
    ],
  )

  return sale.id
}

export async function replaceAllocations(
  db: Session,
  id: number,
  allocations: { saleId: number; receiptId: number; quantity: number }[],
) {
  await db.rows(
    'DELETE FROM sale_allocations WHERE receipt_id IN (SELECT id FROM receipts WHERE product_id=$1)',
    [id],
  )

  for (const row of allocations) {
    await db.rows(
      'INSERT INTO sale_allocations(sale_id,receipt_id,quantity) VALUES ($1,$2,$3)',
      [row.saleId, row.receiptId, row.quantity],
    )
  }
}

export function details(db: Session, id: number) {
  return db.rows(
    `SELECT a.receipt_id AS "receiptId",a.quantity,r.price,CAST(r.date AS text) AS date
 FROM sale_allocations a JOIN receipts r ON r.id=a.receipt_id WHERE a.sale_id=$1 ORDER BY r.date,r.id`,
    [id],
  )
}
