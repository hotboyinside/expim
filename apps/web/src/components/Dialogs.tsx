import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type FormEvent,
} from 'react'
import type { Dashboard, Sale, SaleDetail, Totals } from '@expim/shared'
import { date, money, nameOf, percent } from '../utils/format'
import { request } from '../api'
import { apiRoutes } from '../constants/api'
import { fees, feeKeys, minDate, maxDate } from '../constants/report'
import { readOperation } from '../utils/operation'
import { Icon } from './Icon'

export function Dialog({
  title,
  children,
  close,
  isBusy = false,
}: {
  title: string
  children: ReactNode
  close: () => void
  isBusy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()

    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault()

        if (!isBusy) {
          close()
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && !isBusy) {
          close()
        }
      }}
    >
      <article>
        <header>
          <h2>{title}</h2>
          <button aria-label="Закрыть" disabled={isBusy} onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </article>
    </dialog>
  )
}

export function Operation({
  data,
  close,
  onSaved,
  isReceipt,
}: {
  data: Dashboard
  close: () => void
  onSaved: (day: string) => void
  isReceipt: boolean
}) {
  const [isSale, setSale] = useState(!isReceipt)
  const [isBusy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const today = new Date().toLocaleDateString('sv-SE')

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (isBusy) {
      return
    }

    const input = readOperation(new FormData(event.currentTarget), isSale)
    setBusy(true)
    setError('')

    try {
      await request(isSale ? apiRoutes.sales : apiRoutes.receipts, input)
      onSaved(input.date)
    } catch (reason) {
      setError((reason as Error).message)
      setBusy(false)
    }
  }

  return (
    <Dialog title="Новая операция" close={close} isBusy={isBusy}>
      <form onSubmit={save}>
        <fieldset disabled={isBusy}>
          <div className="tabs">
            <button
              type="button"
              aria-pressed={isSale}
              onClick={() => {
                setSale(true)
                setError('')
              }}
            >
              Продажа
            </button>
            <button
              type="button"
              aria-pressed={!isSale}
              onClick={() => {
                setSale(false)
                setError('')
              }}
            >
              Поступление
            </button>
          </div>
          <label>
            Дата
            <input
              type="date"
              name="date"
              min={minDate}
              max={maxDate}
              required
              defaultValue={today}
            />
          </label>
          <label>
            Товар
            <select name="productId">
              {data.products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          {isSale && (
            <label>
              Площадка
              <select name="marketplaceId">
                {data.marketplaces.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="pair">
            <label>
              Количество, шт.
              <input
                type="number"
                min="1"
                max="100000"
                required
                defaultValue="1"
                name="quantity"
              />
            </label>
            <label>
              {isSale ? 'Цена продажи, ₽' : 'Цена закупки, ₽'}
              <input
                type="number"
                name="price"
                step="0.01"
                min="0"
                max="10000000"
                required
              />
            </label>
          </div>
          {isSale &&
            feeKeys.map((key) => (
              <label key={key}>
                {fees[key]}, ₽
                <input
                  type="number"
                  name={key}
                  min="0"
                  step="0.01"
                  defaultValue="0"
                  max="10000000"
                  required
                />
              </label>
            ))}
          {error && <p role="alert">{error}</p>}
          <button className="primary">
            {isBusy ? 'Сохранение…' : 'Сохранить'}
          </button>
        </fieldset>
      </form>
    </Dialog>
  )
}

function SaleCard({
  data,
  sale,
  expanded,
}: {
  data: Dashboard
  sale: Sale
  expanded: boolean
}) {
  const [detail, setDetail] = useState<SaleDetail>()
  const [error, setError] = useState('')

  useEffect(() => {
    if (expanded) {
      void load()
    }
  }, [expanded, sale.id])

  async function load() {
    try {
      setDetail(await request<SaleDetail>(apiRoutes.sale(sale.id)))
    } catch (reason) {
      setError((reason as Error).message)
    }
  }

  return (
    <details
      open={expanded}
      onToggle={(event) => {
        if (event.currentTarget.open && !expanded && !detail) {
          void load()
        }
      }}
    >
      <summary>
        {date(sale.date)} · {nameOf(data.products, sale.productId)} ·{' '}
        {nameOf(data.marketplaces, sale.marketplaceId)}
      </summary>
      <dl>
        <dt>
          {sale.quantity} × {money(sale.price)}
        </dt>
        <dd>{money(sale.revenue)}</dd>
        <dt>Себестоимость FIFO</dt>
        <dd>−{money(sale.cost)}</dd>
        {!detail && <dt>{error || 'Загрузка партий…'}</dt>}
        {detail?.allocations.map((lot) => (
          <dt className="batch" key={lot.receiptId}>
            {date(lot.date)} · {lot.quantity} × {money(lot.price)}
          </dt>
        ))}
        {feeKeys.map((key) => (
          <div className="line" key={key}>
            <dt>{fees[key]}</dt>
            <dd>−{money(sale[key])}</dd>
          </div>
        ))}
        <dt>Прибыль</dt>
        <dd>
          <strong>{money(sale.profit)}</strong>
        </dd>
        <dt>Маржа</dt>
        <dd>{percent(sale.margin)}</dd>
      </dl>
    </details>
  )
}

export function SalesDetails({
  data,
  rows,
  totals,
}: {
  data: Dashboard
  rows: Sale[]
  totals: Totals
}) {
  if (!rows.length) {
    return <p>Нет продаж за выбранный период</p>
  }

  return (
    <>
      <dl>
        <dt>Выручка</dt>
        <dd>{money(totals.revenue)}</dd>
        <dt>Себестоимость</dt>
        <dd>{money(totals.cost)}</dd>
        <dt>Расходы</dt>
        <dd>{money(totals.expenses)}</dd>
        <dt>Прибыль</dt>
        <dd>{money(totals.profit)}</dd>
        <dt>Маржинальность</dt>
        <dd>{percent(totals.margin)}</dd>
      </dl>
      <h3>Продажи · {rows.length}</h3>
      {rows.map((sale) => (
        <SaleCard
          key={sale.id}
          data={data}
          sale={sale}
          expanded={rows.length === 1}
        />
      ))}
    </>
  )
}
