import { useEffect, useState } from 'react'
import type { Dashboard } from '@expim/shared'
import { Icon } from './components/Icon'
import { Breakdown, Journal } from './components/Tables'
import { Charts } from './components/Charts'
import { Dialog, Operation, SalesDetails } from './components/Dialogs'
import { date } from './utils/format'
import { getCards, selectSales, type SalesPanel } from './utils/report'
import { request } from './api'
import { apiRoutes } from './constants/api'
import { allTime, minDate, maxDate } from './constants/report'
import { pages, pageKeys, type Page } from './constants/pages'

type Panel = 'period' | 'operation' | SalesPanel

export function App() {
  const [page, setPage] = useState<Page>('overview')
  const [period, setPeriod] = useState(allTime)
  const [version, setVersion] = useState(0)
  const [panel, setPanel] = useState<Panel>()
  const [data, setData] = useState<Dashboard>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const close = () => setPanel(undefined)
  const showSummary = (title: string) => {
    if (data) {
      setPanel({ title, rows: data.sales, totals: data.totals })
    }
  }

  const navigate = (next: Page) => {
    setPage(next)
    setNotice('')
  }

  useEffect(() => {
    let active = true
    setError('')
    setData(undefined)
    const query = period.from ? '?' + new URLSearchParams(period) : ''
    request<Dashboard>(apiRoutes.dashboard + query)
      .then((result) => {
        if (active) {
          setData(result)
        }
      })
      .catch((reason) => {
        if (active) {
          setError(reason.message)
        }
      })

    return () => {
      active = false
    }
  }, [period, version])

  function saved(day: string) {
    close()
    const outside = period.from && (day < period.from || day > period.to)

    if (outside) {
      setPeriod(allTime)
    }

    setNotice(
      outside
        ? 'Операция сохранена. Показаны данные за всё время.'
        : 'Операция сохранена',
    )
    setVersion((n) => n + 1)
  }

  const cards = data ? getCards(data) : []

  return (
    <div className="layout">
      <aside>
        <div className="brand">
          <svg aria-hidden="true" width="32" height="32" viewBox="0 0 32 32">
            <rect
              width="32"
              height="32"
              rx="9"
              fill="var(--color-brand-background)"
            />
            <path
              d="M8 8h18l-3 4H5zm0 6h15l-3 4H5zm0 6h18l-3 4H5z"
              fill="var(--color-brand-symbol)"
            />
          </svg>
          EXPIM
        </div>
        <nav>
          {pageKeys.map((key) => (
            <button
              key={key}
              aria-current={page === key ? 'page' : undefined}
              onClick={() => navigate(key)}
            >
              <Icon name={key} />
              {pages[key]}
            </button>
          ))}
        </nav>
        <footer>
          Управленческий учёт
          <br />
          Ozon · Wildberries
        </footer>
      </aside>
      <main>
        <header className="top">
          <h1>{pages[page]}</h1>
          <div className="actions">
            <button className="period" onClick={() => setPanel('period')}>
              <Icon name="calendar" />
              {period.from
                ? date(period.from) + ' — ' + date(period.to)
                : 'За всё время'}
              <Icon name="down" size={15} />
            </button>
            <button
              className="primary"
              disabled={!data}
              onClick={() => setPanel('operation')}
            >
              <Icon name="plus" />
              Добавить
            </button>
          </div>
        </header>
        {notice && (
          <div role="status">
            {notice}
            <button onClick={() => setNotice('')} aria-label="Скрыть">
              <Icon name="close" />
            </button>
          </div>
        )}
        {error && (
          <p role="alert">
            {error}{' '}
            <button className="link" onClick={() => setVersion((n) => n + 1)}>
              Повторить
            </button>
          </p>
        )}
        {!data && !error && <p>Загрузка отчёта…</p>}
        {data && page === 'overview' && (
          <>
            <div className="cards">
              {cards.map((card) => (
                <button
                  key={card.key}
                  data-metric={card.key}
                  onClick={() =>
                    card.key === 'stockValue'
                      ? navigate('stock')
                      : showSummary(card.title)
                  }
                >
                  <span>
                    <Icon name={card.icon} />
                    {card.title}
                    <Icon name="arrow" size={16} />
                  </span>
                  <strong>{card.value}</strong>
                </button>
              ))}
            </div>
            <Charts
              data={data}
              onFees={() => showSummary('Расходы')}
              onDay={(day) =>
                setPanel({
                  title: date(day.date),
                  rows: selectSales(data.sales, 'date', day.date),
                  totals: day,
                })
              }
            />
            <Breakdown data={data} open={setPanel} />
          </>
        )}
        {data && page !== 'overview' && (
          <Journal
            kind={page}
            data={data}
            openSale={(sale) =>
              setPanel({
                title: 'Продажа №' + sale.id,
                rows: [sale],
                totals: sale,
              })
            }
          />
        )}
      </main>
      {panel === 'period' && (
        <Dialog title="Период отчёта" close={close}>
          <PeriodForm
            period={period}
            apply={(value) => {
              setPeriod(value)
              setNotice('')
              close()
            }}
          />
        </Dialog>
      )}
      {panel === 'operation' && data && (
        <Operation
          data={data}
          close={close}
          onSaved={saved}
          isReceipt={page === 'receipts'}
        />
      )}
      {typeof panel === 'object' && data && (
        <Dialog title={panel.title} close={close}>
          <SalesDetails data={data} rows={panel.rows} totals={panel.totals} />
        </Dialog>
      )}
    </div>
  )
}

function PeriodForm({
  period,
  apply,
}: {
  period: typeof allTime
  apply: (value: typeof allTime) => void
}) {
  const [from, setFrom] = useState(period.from)
  const [to, setTo] = useState(period.to)

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        apply({ from, to })
      }}
    >
      <label>
        С
        <input
          type="date"
          required
          min={minDate}
          max={to || maxDate}
          value={from}
          onChange={(event) => setFrom(event.target.value)}
        />
      </label>
      <label>
        По включительно
        <input
          type="date"
          required
          min={from || minDate}
          max={maxDate}
          value={to}
          onChange={(event) => setTo(event.target.value)}
        />
      </label>
      <button className="primary">Применить</button>
      <button type="button" onClick={() => apply(allTime)}>
        За всё время
      </button>
    </form>
  )
}
