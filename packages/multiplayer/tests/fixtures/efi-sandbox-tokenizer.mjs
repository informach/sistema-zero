import { createRequire } from 'node:module'

const require = createRequire(new URL('../../../studio/package.json', import.meta.url))
const { chromium } = require('@playwright/test')
let body = ''
for await (const part of process.stdin) {
  body += part
  if (body.length > 4096) throw new Error('Input too large')
}
const input = JSON.parse(body)
const url = new URL(input.url)
if (
  url.protocol !== 'http:' ||
  url.hostname !== '127.0.0.1' ||
  !url.port ||
  url.username ||
  url.password
)
  throw new Error('Loopback required')
let browser
try {
  browser = await chromium.launch({ channel: 'chromium', headless: true, timeout: 15000 })
  process.stderr.write('browser-launched\n')
  const page = await browser.newPage()
  await page.goto(url.href, { timeout: 15000 })
  await page.waitForFunction(() => typeof window.mp12Tokenize === 'function', null, {
    timeout: 10000,
  })
  process.stderr.write('tokenizer-loaded\n')
  let timer
  try {
    const result = await Promise.race([
      page.evaluate(async (config) => {
        const r = await window.mp12Tokenize(
          { accountIdentifier: config.accountIdentifier, environment: 'sandbox' },
          config.reuse,
        )
        return { payment_token: r.payment_token, card_mask: r.card_mask }
      }, input),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('Tokenization deadline')), 25000)
      }),
    ])
    process.stdout.write(JSON.stringify(result))
  } finally {
    clearTimeout(timer)
  }
} catch (error) {
  process.stderr.write(`node-probe-failed:${error.name}\n`)
  process.exitCode = 1
} finally {
  await browser?.close()
}
