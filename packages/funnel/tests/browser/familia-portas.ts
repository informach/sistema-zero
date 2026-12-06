/**
 * Run after `bun run build`: node --import tsx tests/browser/familia-portas.ts
 *
 * As duas portas do pacote da família (`/familia` e `/kids/familia`, proposta Família de
 * 03/12/2026). Sobe o build com `FAMILY_COMMERCE_ENABLED=true` e confere, nas duas: status, um h1,
 * o botão "Ver o pacote da família" levando ao quadro, o quadro IGUAL nas duas (mesmo texto, mesmo
 * preço, só a porta muda nos links), os links da assinatura no Família e as larguras de 320 a 1440
 * sem rolagem lateral. Capturas em `tmp/familia-portas` para revisão. `QA_CHROME_CHANNEL=chrome`
 * usa o Chrome instalado e `QA_CHROMIUM_PATH` um Chromium já baixado.
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { type Browser, chromium } from 'playwright'

const cwd = fileURLToPath(new URL('../../', import.meta.url))
const output = resolve(cwd, '../../tmp/familia-portas')
const familia = 'https://familia.qa.example'

const app = spawn('node', ['dist/server/entry.mjs'], {
  cwd,
  windowsHide: true,
  stdio: ['ignore', 'pipe', 'pipe'],
  env: {
    ...process.env,
    NODE_ENV: 'development',
    HOST: '127.0.0.1',
    PORT: '0',
    DATABASE_URL: 'postgres://qa:qa@127.0.0.1:1/qa',
    // Nenhuma chamada à borda: a porta não lê o catálogo (o preço é o do Core).
    GATEWAY_URL: 'http://127.0.0.1:1',
    FUNNEL_HMAC_SECRET: 'qa-isolated-local',
    FUNNEL_INTERNAL_TOKEN: 'qa-isolated-local',
    COMMUNITY_URL: familia,
    FAMILY_COMMERCE_ENABLED: 'true',
    SENTRY_DSN: '',
    TRUST_PROXY: 'false',
  },
})

const PORTAS = [
  { porta: 'pais', path: '/familia', h1: 'Aprender e encontrar recursos para a sua família.' },
  { porta: 'kids', path: '/kids/familia', h1: 'Seu filho aprendendo a criar jogos.' },
] as const

let browser: Browser | undefined
try {
  const origin = await new Promise<string>((done, fail) => {
    let log = ''
    const timer = setTimeout(() => fail(new Error(`Server did not start: ${log}`)), 30000)
    const started = (chunk: Buffer) => {
      log = (log + chunk.toString()).slice(-4000)
      const url = log.match(/Server listening on (http:\/\/127\.0\.0\.1:\d+)/)?.[1]
      if (url) {
        clearTimeout(timer)
        done(url)
      }
    }
    app.stdout.on('data', started)
    app.stderr.on('data', started)
    app.once('error', (error) => {
      clearTimeout(timer)
      fail(error)
    })
    app.once('exit', (code) => {
      clearTimeout(timer)
      fail(new Error(`Server exited ${code}: ${log}`))
    })
  })
  await mkdir(output, { recursive: true })
  browser = await chromium.launch(
    process.env.QA_CHROME_CHANNEL
      ? { channel: process.env.QA_CHROME_CHANNEL }
      : process.env.QA_CHROMIUM_PATH
        ? { executablePath: process.env.QA_CHROMIUM_PATH }
        : {},
  )
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    reducedMotion: 'reduce',
  })
  await context.addCookies([{ name: 'sz_metrics', value: 'rejected', url: origin }])
  // Só as métricas do próprio funil podem ser chamadas; qualquer outra API reprova.
  await context.route(`${origin}/api/**`, async (route) => {
    const path = new URL(route.request().url()).pathname
    assert.ok(path === '/api/events' || path.startsWith('/api/analytics/'), path)
    await route.fulfill({ status: 204 })
  })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  const quadros: string[] = []
  for (const { porta, path, h1 } of PORTAS) {
    const res = await page.goto(`${origin}${path}`, { waitUntil: 'load' })
    assert.equal(res?.status(), 200, path)
    assert.equal(res?.headers()['cache-control'], 'no-store', path)
    assert.equal(await page.locator('h1').count(), 1, path)
    assert.equal((await page.locator('h1').innerText()).trim(), h1, path)
    assert.equal(await page.locator('meta[name="robots"][content*="noindex"]').count(), 1, path)

    const ver = page.getByRole('link', { name: 'Ver o pacote da família' })
    assert.equal(await ver.getAttribute('href'), '#pacote', path)
    await ver.click()
    await page.waitForFunction(() => location.hash === '#pacote')
    assert.ok(await page.locator('#pacote').isVisible(), path)

    const quadro = page.locator('[data-quadro-do-pacote]')
    assert.equal(await quadro.count(), 1, path)
    const texto = await quadro.innerText()
    for (const trecho of ['R$ 297', 'R$ 3.190', 'R$ 49,90', '2 adultos responsáveis e 2 crianças'])
      assert.ok(texto.includes(trecho), `${path}: ${trecho}`)
    assert.equal(
      await page.getByRole('link', { name: 'Assinar por mês' }).getAttribute('href'),
      `${familia}/conta/assinar?plano=mensal&porta=${porta}`,
    )
    assert.equal(
      await page.getByRole('link', { name: 'Assinar por 12 meses' }).getAttribute('href'),
      `${familia}/conta/assinar?plano=anual&porta=${porta}`,
    )
    // O mesmo quadro: o HTML só difere na porta dos links.
    quadros.push(
      (await quadro.evaluate((el) => el.outerHTML)).replaceAll(`porta=${porta}`, 'porta=X'),
    )

    for (const width of [320, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const scroll = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      assert.ok(scroll <= 0, `${path} @${width}: rolagem lateral de ${scroll}px`)
      if (width === 390 || width === 1440)
        await page.screenshot({ path: resolve(output, `${porta}-${width}.png`), fullPage: true })
    }
    await page.setViewportSize({ width: 1280, height: 900 })
  }
  assert.equal(quadros[0], quadros[1], 'o quadro do pacote difere entre as portas')
  assert.deepEqual(errors, [])
  console.log(JSON.stringify({ portas: PORTAS.length, widths: 5, errors, screenshots: output }))
} finally {
  await browser?.close()
  app.kill()
}
