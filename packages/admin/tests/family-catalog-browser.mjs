import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { EventEmitter, once } from 'node:events'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '../../..')
const admin = createRequire(new URL('../package.json', import.meta.url))
const studio = createRequire(new URL('../../studio/package.json', import.meta.url))
const { chromium } = studio('playwright-core')
const postcss = createRequire(admin.resolve('@tailwindcss/postcss'))('postcss')
const from = resolve(here, '../src/app/globals.css')
const css = (
  await postcss([admin('@tailwindcss/postcss')({ base: resolve(here, '..') })]).process(
    readFileSync(from, 'utf8'),
    { from },
  )
).css
const temp = mkdtempSync(join(tmpdir(), 'sz-family-catalog-browser-'))
const artifacts = resolve(root, '.cache/fase1-familias/catalogo')
mkdirSync(artifacts, { recursive: true })
const source = JSON.parse(
  execFileSync(
    'bun',
    [
      '--eval',
      "import { familyCatalogSourceView } from './packages/catalog/src/domain/pricing/family-catalog.ts'; console.log(JSON.stringify(familyCatalogSourceView(() => crypto.randomUUID(), new Date('2026-11-29T12:00:00.000Z'))))",
    ],
    { cwd: root, encoding: 'utf8' },
  ),
)
const loadEvents = new EventEmitter()
const requests = [],
  errors = [],
  receipts = new Map()
let failLoad = true,
  losePreparationReply = true,
  deferLoad = false,
  pendingLoad
let server, browser
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/family-catalog-browser.tsx',
      '--target',
      'browser',
      '--define',
      'process.env={"NODE_ENV":"production"}',
      '--outfile',
      join(temp, 'fixture.js'),
    ],
    { cwd: resolve(here, '..'), stdio: 'pipe' },
  )
  const js = readFileSync(join(temp, 'fixture.js'))
  server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local')
    const send = (body, status = 200) => {
      if (!res.destroyed) {
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(body))
      }
    }
    if (url.pathname.startsWith('/api/')) {
      let raw = ''
      for await (const chunk of req) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      requests.push({
        path: url.pathname,
        method: req.method,
        audience: url.searchParams.get('audience'),
        body,
      })
      if (url.pathname.endsWith('/source')) {
        if (failLoad) {
          failLoad = false
          return send({ error: { message: 'Fonte temporariamente indisponível' } }, 503)
        }
        if (deferLoad) {
          pendingLoad = () => send(source)
          loadEvents.emit('held')
          return
        }
        return send(source)
      }
      if (url.pathname.endsWith('/prepare')) {
        assert.equal(body.expectedSourceSha256, source.sourceSha256)
        if (!receipts.has(body.operationId)) {
          const products = [...new Set(source.offers.map((offer) => offer.productKey))].map(
            (key) => ({ key, id: randomUUID(), created: true }),
          )
          receipts.set(body.operationId, {
            operationId: body.operationId,
            sourceSha256: source.sourceSha256,
            preparedAt: '2026-11-29T12:00:00.000Z',
            products,
            offers: source.offers.map((offer) => ({
              id: randomUUID(),
              productId: products.find((product) => product.key === offer.productKey).id,
              code: offer.code,
              created: true,
            })),
          })
        }
        // Falha de transporte depois da escrita: a UI deve consultar a mesma operação.
        if (losePreparationReply) {
          losePreparationReply = false
          return send(
            { error: { message: 'Resposta temporariamente indisponível. Tente de novo.' } },
            503,
          )
        }
        return send(receipts.get(body.operationId))
      }
      return send({ error: { message: 'Rota não prevista pela prova' } }, 404)
    }
    if (url.pathname === '/fixture.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' })
      return res.end(js)
    }
    if (url.pathname === '/style.css') {
      res.writeHead(200, { 'content-type': 'text/css' })
      return res.end(css)
    }
    if (
      url.pathname.startsWith('/images/') ||
      url.pathname.endsWith('.webp') ||
      url.pathname.endsWith('.svg')
    ) {
      res.writeHead(404)
      return res.end()
    }
    res.writeHead(200, { 'content-type': 'text/html' })
    res.end(
      '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>',
    )
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  browser = await chromium.launch({
    headless: true,
    ...(process.env.SZ_CHECK_CHROMIUM
      ? { executablePath: process.env.SZ_CHECK_CHROMIUM }
      : process.platform === 'win32'
        ? { channel: 'chrome' }
        : {}),
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => {
    errors.push(error.message)
    console.error(error.message)
  })
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/catalogo/familias`)
  await page.getByRole('button', { name: 'Tentar de novo', exact: true }).click()
  await page.getByRole('heading', { name: 'O que cada compra entrega', exact: true }).waitFor()
  assert.equal(await page.locator('tbody tr').count(), 13)
  await page.getByText('Pagamento único · 12 meses', { exact: true }).first().waitFor()
  await page
    .getByText('Avatar e quarto fazem parte do perfil em todos os planos.', { exact: false })
    .waitFor()
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    const mobileCoverage = page
      .locator('tbody tr')
      .first()
      .locator('p')
      .filter({ hasText: 'Até 2 perfis.' })
    assert.equal(await mobileCoverage.isVisible(), width < 768)
    await page.screenshot({ path: join(artifacts, `catalogo-${width}.png`), fullPage: true })
  }
  await page.setViewportSize({ width: 1024, height: 1000 })
  await page.getByRole('button', { name: 'Preparar rascunhos', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Preparar rascunhos', exact: true })
    .click()
  await page.getByRole('alert').filter({ hasText: 'Resposta temporariamente' }).waitFor()
  await page.getByRole('button', { name: 'Preparar rascunhos', exact: true }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Preparar rascunhos', exact: true })
    .click()
  await page.getByText('Preparação confirmada', { exact: true }).waitFor()
  const preparations = requests.filter((request) => request.path.endsWith('/prepare'))
  assert.equal(preparations.length, 2)
  assert.deepEqual(preparations[0].body, preparations[1].body)
  assert.equal(receipts.size, 1)
  assert.equal(
    preparations.every((request) => request.audience === 'kids'),
    true,
  )
  await page.screenshot({ path: join(artifacts, 'preparacao-confirmada.png'), fullPage: true })
  deferLoad = true
  const held = once(loadEvents, 'held', { signal: AbortSignal.timeout(15_000) })
  const sourceRequest = page.waitForRequest((request) =>
    request.url().includes('/family-prices/source'),
  )
  await page.getByRole('button', { name: 'Atualizar tabela', exact: true }).click()
  await sourceRequest
  await held
  await page.getByRole('button', { name: 'Selecionar Adultos', exact: true }).click()
  await page.getByText('O catálogo das famílias fica no Kids', { exact: true }).waitFor()
  if (pendingLoad) pendingLoad()
  assert.equal(
    await page.getByRole('button', { name: 'Conferir preparação', exact: true }).count(),
    0,
  )
  deferLoad = false
  await page.getByRole('button', { name: 'Abrir no Kids', exact: true }).click()
  await page.getByRole('heading', { name: 'O que cada compra entrega', exact: true }).waitFor()
  assert.equal(await page.getByText('Preparação confirmada', { exact: true }).count(), 0)
  const consoleTheme = await page.evaluate(() => ({
    background: getComputedStyle(document.body).backgroundColor,
    foreground: getComputedStyle(document.body).color,
    primary: getComputedStyle(document.documentElement).getPropertyValue('--primary'),
  }))
  await page.emulateMedia({ colorScheme: 'dark' })
  assert.deepEqual(
    await page.evaluate(() => ({
      background: getComputedStyle(document.body).backgroundColor,
      foreground: getComputedStyle(document.body).color,
      primary: getComputedStyle(document.documentElement).getPropertyValue('--primary'),
    })),
    consoleTheme,
  )
  await page.screenshot({ path: join(artifacts, 'catalogo-tema-console.png'), fullPage: true })
  assert.deepEqual(errors, [])
  console.log(
    'OK: fonte real, 13 ofertas, erro/retomada, mesma operação após perda de resposta, cinco larguras e isolamento entre comunidades.',
  )
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  assert.equal(dirname(temp), tmpdir())
  rmSync(temp, { recursive: true, force: true })
}
