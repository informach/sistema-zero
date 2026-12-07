import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
const dir = process.argv[2]
const nomes = process.argv.slice(3)
const browser = await chromium.launch({ timeout: 90000 })
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
for (const nome of nomes) {
  await page.goto(pathToFileURL(`${dir}/${nome}.html`).href)
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${dir}/${nome}.png`, fullPage: true })
}
await browser.close()
console.log('ok')
