import { useState, type ReactNode } from 'react'
import type { Dashboard, Sale, Totals } from '@expim/shared'
import { date, money, nameOf, percent } from '../utils/format'
import {
  financialColumns,
  stockColumns,
  salesColumns,
  receiptColumns,
} from '../constants/report'
import { selectSales, type SalesPanel } from '../utils/report'
import { Icon } from './Icon'

function Amount({ value }: { value: number }) {
  return (
    <strong className={value < 0 ? 'negative' : 'positive'}>
      {money(value)}
    </strong>
  )
}

export function Table({
  labels,
  children,
  hasRows,
}: {
  labels: string[]
  children: ReactNode
  hasRows: boolean
}) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {labels.map((label) => (
              <th key={label}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {children}
          {!hasRows && (
            <tr>
              <td className="empty" colSpan={labels.length}>
                За выбранный период операций нет
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function Cells({ row }: { row: Totals }) {
  return (
    <>
      <td>{money(row.revenue)}</td>
      <td>{money(row.cost)}</td>
      <td>{money(row.expenses)}</td>
      <td>
        <Amount value={row.profit} />
      </td>
      <td>{percent(row.margin)}</td>
    </>
  )
}

export function Breakdown({
  data,
  open,
}: {
  data: Dashboard
  open: (panel: SalesPanel) => void
}) {
  const [isProduct, setProduct] = useState(true)
  const rows = isProduct ? data.byProduct : data.byMarketplace
  const key = isProduct ? 'productId' : 'marketplaceId'

  return (
    <section>
      <header>
        <h2>Финансовый результат</h2>
        <div className="tabs">
          <button aria-pressed={isProduct} onClick={() => setProduct(true)}>
            По товарам
          </button>
          <button aria-pressed={!isProduct} onClick={() => setProduct(false)}>
            По площадкам
          </button>
        </div>
      </header>
      <Table
        labels={[isProduct ? 'Товар' : 'Площадка', ...financialColumns, '']}
        hasRows={!!rows.length}
      >
        {rows.map((row) => {
          const show = () =>
            open({
              title: row.name,
              rows: selectSales(data.sales, key, row.id),
              totals: row,
            })

          return (
            <tr key={row.id}>
              <td>
                <button className="plain" onClick={show}>
                  {row.name}
                </button>
              </td>
              <Cells row={row} />
              <td>
                <Icon name="next" size={15} />
              </td>
            </tr>
          )
        })}
        {!!rows.length && (
          <tr className="total">
            <td>Итого</td>
            <Cells row={data.totals} />
            <td />
          </tr>
        )}
      </Table>
    </section>
  )
}

export function Journal({
  data,
  kind,
  openSale,
}: {
  data: Dashboard
  kind: 'sales' | 'receipts' | 'stock'
  openSale: (sale: Sale) => void
}) {
  if (kind === 'stock') {
    return (
      <section>
        <header>
          <h2>Остатки на конец периода</h2>
          <strong>
            {data.stockQuantity} шт. · {money(data.stockValue)}
          </strong>
        </header>
        {data.stock.map((item) => (
          <details key={item.id} open>
            <summary>
              {item.name} · {item.quantity} шт. · {money(item.value)}
            </summary>
            <Table labels={stockColumns} hasRows={!!item.lots.length}>
              {item.lots.map((row) => (
                <tr key={row.id}>
                  <td>{date(row.date)}</td>
                  <td>{row.quantity}</td>
                  <td>{money(row.price)}</td>
                  <td>{money(row.price * row.quantity)}</td>
                </tr>
              ))}
            </Table>
          </details>
        ))}
      </section>
    )
  }

  if (kind === 'receipts') {
    return (
      <section>
        <Table labels={receiptColumns} hasRows={!!data.receipts.length}>
          {[...data.receipts].reverse().map((row) => (
            <tr key={row.id}>
              <td>{date(row.date)}</td>
              <td>{nameOf(data.products, row.productId)}</td>
              <td>{row.quantity}</td>
              <td>{money(row.price)}</td>
              <td>{money(row.price * row.quantity)}</td>
            </tr>
          ))}
        </Table>
      </section>
    )
  }

  return (
    <section>
      <Table labels={salesColumns} hasRows={!!data.sales.length}>
        {[...data.sales].reverse().map((row) => (
          <tr key={row.id}>
            <td>
              <button className="link" onClick={() => openSale(row)}>
                {date(row.date)}
              </button>
            </td>
            <td>{nameOf(data.products, row.productId)}</td>
            <td>{nameOf(data.marketplaces, row.marketplaceId)}</td>
            <td>{row.quantity}</td>
            <td>{money(row.price)}</td>
            <Cells row={row} />
          </tr>
        ))}
      </Table>
    </section>
  )
}
