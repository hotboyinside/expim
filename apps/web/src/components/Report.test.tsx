import { renderToStaticMarkup } from 'react-dom/server'
import { test, expect } from 'vitest'
import { demo } from '../../../../services/api/src/demo'
import {
  setup,
  report,
} from '../../../../services/api/src/modules/ledger/service'
import { Charts } from './Charts'
import { Breakdown, Journal } from './Tables'
import { SalesDetails } from './Dialogs'

test('сводка, журналы и детализация отображают отчёт API', async () => {
  const db = demo()

  try {
    await setup(db)
    const data = await db.transaction((session) => report(session))
    const noop = () => undefined
    const html = renderToStaticMarkup(
      <>
        <Charts data={data} onDay={noop} onFees={noop} />
        <Breakdown data={data} open={noop} />
        <SalesDetails data={data} rows={data.sales} totals={data.totals} />
        {(['sales', 'receipts', 'stock'] as const).map((kind) => (
          <Journal key={kind} data={data} kind={kind} openSale={noop} />
        ))}
      </>,
    ).replaceAll('\u00a0', ' ')

    for (const text of [
      '1 610 ₽',
      '2 800 ₽',
      '23,33%',
      'Товар А',
      'Wildberries',
      '1 290 ₽',
      'Себестоимость FIFO',
    ]) {
      expect(html).toContain(text)
    }
  } finally {
    await db.close()
  }
})

test('график отмечает убыток и показывает пустое кольцо при нулевых расходах', async () => {
  const db = demo()

  try {
    await setup(db)
    const data = await db.transaction((session) =>
      report(session, { to: '2026-12-04' }),
    )

    const day = {
      ...data.totals,
      date: '2026-12-04',
      revenue: 100,
      cost: 300,
      profit: -200,
      margin: -200,
    }

    const noop = () => undefined
    const html = renderToStaticMarkup(
      <Charts
        data={{ ...data, totals: day, daily: [day] }}
        onDay={noop}
        onFees={noop}
      />,
    )

    expect(html).toContain('data-loss="true"')
    expect(html).toContain('data-empty="true"')
    expect(html).not.toMatch(/NaN|Infinity/)
  } finally {
    await db.close()
  }
})
