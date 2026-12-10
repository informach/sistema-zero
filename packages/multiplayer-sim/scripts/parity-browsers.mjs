// Node owns the Playwright transport. Each browser uses a fresh anonymous context.

import { writeFile } from 'node:fs/promises'
import { chromium, firefox, webkit } from 'playwright-core'

const [url, output] = process.argv.slice(2)
if (!url || !output || new URL(url).hostname !== '127.0.0.1')
  throw new Error('Local parity URL required.')
const traces = {}
for (const [name, type] of Object.entries({ chromium, firefox, webkit })) {
  const browser = await type.launch({ headless: true })
  try {
    const context = await browser.newContext()
    // Only synthetic, local fixtures are permitted by this runner.
    await context.route('**/*', (route) =>
      new URL(route.request().url()).origin === new URL(url).origin
        ? route.continue()
        : route.abort(),
    )
    const page = await context.newPage()
    page.on('console', (message) => {
      if (message.text().startsWith('multiplayer-parity:'))
        console.log(`${name}: ${message.text()}`)
    })
    await page.goto(url)
    await page.waitForFunction(() => typeof window.multiplayerReplay === 'function')
    traces[name] = await page.evaluate(() => window.multiplayerReplay())
    traces[name].runtimeVersion = browser.version()
    console.log(
      JSON.stringify({
        host: name,
        ticks: traces[name].ticks,
        tickP95Ms: traces[name].tickP95Ms,
        elapsedMs: traces[name].elapsedMs,
      }),
    )
  } finally {
    await browser.close()
  }
}
await writeFile(output, JSON.stringify(traces))
