import type { CSSProperties } from 'react'
import type { Dashboard } from '@expim/shared'
import { date, money, percent } from '../utils/format'
import { fees, feeKeys } from '../constants/report'
import { getChartAxis, getExpenseChart } from '../utils/charts'
import styles from './Charts.module.css'

export function Charts({
  data,
  onDay,
  onFees,
}: {
  data: Dashboard
  onDay: (day: Dashboard['daily'][number]) => void
  onFees: () => void
}) {
  const { daily, totals } = data
  const { ticks, scale, bottom } = getChartAxis(daily)
  const { share, commissionEnd, logisticsEnd } = getExpenseChart(totals)
  const ringStyle: CSSProperties &
    Record<'--commission-end' | '--logistics-end', string> = {
    '--commission-end': commissionEnd + '%',
    '--logistics-end': logisticsEnd + '%',
  }

  return (
    <div className={styles.charts}>
      <section>
        <header>
          <h2>Выручка и прибыль</h2>
          <div className={styles.legend}>
            <span>Выручка</span>
            <span>Прибыль</span>
          </div>
        </header>
        {!daily.length && <p className="empty">Нет продаж за период</p>}
        {!!daily.length && (
          <div className={styles.plot}>
            <div className={styles.axis}>
              {ticks.map((tick) => (
                <span key={tick}>
                  {(tick / 100).toLocaleString('ru-RU', {
                    notation: 'compact',
                  })}
                </span>
              ))}
            </div>
            <div className={styles.scroll}>
              <div
                className={styles.canvas}
                style={{ minWidth: daily.length * 86 }}
              >
                {ticks.map((tick) => (
                  <i key={tick} style={{ bottom: scale(tick - bottom) }} />
                ))}
                {daily.map((day) => (
                  <button
                    type="button"
                    key={day.date}
                    onClick={() => onDay(day)}
                    title={
                      date(day.date) +
                      ' · Выручка ' +
                      money(day.revenue) +
                      ' · Прибыль ' +
                      money(day.profit)
                    }
                  >
                    {[day.revenue, day.profit].map((amount, index) => (
                      <b
                        key={index}
                        data-loss={amount < 0}
                        style={{
                          height: scale(Math.abs(amount)),
                          bottom: scale(Math.min(0, amount) - bottom),
                        }}
                      />
                    ))}
                    <small>{date(day.date).slice(0, 5)}</small>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
      <section>
        <header>
          <h2>Структура расходов</h2>
          <button className="link" onClick={onFees}>
            Подробнее
          </button>
        </header>
        <div className={styles.fees}>
          <div
            className={styles.ring}
            style={ringStyle}
            data-empty={!totals.expenses}
          >
            <div>
              <small>Всего</small>
              <strong>{money(totals.expenses)}</strong>
            </div>
          </div>
          <div className={styles.list}>
            {feeKeys.map((key) => (
              <div key={key} data-fee={key}>
                <span>{fees[key]}</span>
                <div>
                  {money(totals[key])}{' '}
                  <small>{percent(Math.round(share(key)))}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
