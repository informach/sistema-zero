import { chromium } from '@playwright/test'
import { pathToFileURL } from 'node:url'
const [dir, out, ...nomes] = process.argv.slice(2)
const browser = await chromium.launch({ timeout: 90000 })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
for (const nome of nomes) {
  await page.goto(pathToFileURL(`${dir}/${nome}.dc.html`).href)
  await page.waitForTimeout(2500)
  await page.screenshot({ path: `${out}/canvas-${nome}.png`, fullPage: true })
}
await browser.close()
console.log('ok')
