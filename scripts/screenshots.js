// Capture the built application, including real interactions, with no network APIs.
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
const server = await preview({ preview: { host: '127.0.0.1', port: 4175, strictPort: true } })
let browser
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
  const page = await browser.newPage({
    viewport: { width: 1360, height: 980 },
    reducedMotion: 'reduce',
    locale: 'en-MY',
    timezoneId: 'Asia/Kuala_Lumpur',
  })
  await mkdir('docs/screenshots', { recursive: true })
  const snap = async (name, fullPage = true) => {
    await page.mouse.move(1, 1)
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(Array.from(document.images, (i) => i.decode()))
    })
    await page.screenshot({
      path: 'docs/screenshots/' + name + '.png',
      fullPage,
      animations: 'disabled',
    })
  }
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'RB Float' }).waitFor()
  await snap('order-lab')
  await page.getByText('Preview offer', { exact: true }).click()
  await page.getByText('Bahasa Melayu', { exact: true }).click()
  await snap('checkout', false)
  await page.getByText('Ya, tambah', { exact: true }).click()
  await page.getByRole('link', { name: 'Activity' }).click()
  await page.getByText('Accepted', { exact: true }).last().waitFor()
  await snap('activity')
  for (const name of ['Impact', 'Benchmarks']) {
    await page.getByRole('link', { name }).click()
    await page.locator('nav [aria-current]').filter({ hasText: name }).waitFor()
    await snap(name.toLowerCase())
  }
  await page.getByRole('link', { name: 'Order lab' }).click()
  await page.getByText('Scenarios', { exact: true }).click()
  await page.getByText('Float sold out').click()
  await page.getByText('Decision trace', { exact: true }).click()
  await page
    .locator('ol')
    .getByText(/Unavailable/)
    .waitFor()
  await page.evaluate(() => window.scrollTo(0, 0))
  await snap('replanning')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload({ waitUntil: 'networkidle' })
  await snap('mobile')
} finally {
  await browser?.close()
  await server.close()
}
