import { backdatedReceipt } from './constants/operations.js'
import { strict as assert } from 'node:assert'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { demo } from '../services/api/src/demo.js'
import { buildApp } from '../services/api/src/app.js'
import { setup } from '../services/api/src/modules/ledger/service.js'

const browser = await chromium.launch()

try {
  for (const width of [1440, 390]) {
    const db = demo()
    await setup(db)
    const app = buildApp(db)
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    page.setDefaultTimeout(5000)

    try {
      await page.route('http://expim.local/**', async (route) => {
        const req = route.request()
        const url = new URL(req.url())

        if (url.pathname.startsWith('/api/')) {
          const result = await app.inject({
            method: req.method() as 'GET' | 'POST',
            url: url.pathname + url.search,
            payload: req.postDataJSON() ?? undefined,
          })

          await route.fulfill({
            status: result.statusCode,
            contentType: 'application/json',
            body: result.body,
          })

          return
        }

        const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1)
        await route.fulfill({ path: resolve('apps/web/dist', file) })
      })
      await page.goto('http://expim.local/')
      await page.getByText('1 610 ₽').first().waitFor()
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      )
      await page.getByRole('button', { name: 'По площадкам' }).click()
      await page.getByRole('button', { name: 'Ozon' }).click()
      await page.getByText(/05.12.2026 · Товар А/).click()
      await page.getByText(/01.12.2026 · 1 × 800/).waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Добавить' }).click()
      await page
        .getByRole('button', { name: 'Поступление', exact: true })
        .click()
      await page.getByLabel('Дата').fill(backdatedReceipt.date)
      await page
        .getByLabel('Цена закупки')
        .fill(String(backdatedReceipt.price / 100))
      await page.getByRole('button', { name: 'Сохранить' }).click()
      await page.getByText('2 110 ₽').first().waitFor()
    } finally {
      await page.close()
      await app.close()
    }
  }
} finally {
  await browser.close()
}
