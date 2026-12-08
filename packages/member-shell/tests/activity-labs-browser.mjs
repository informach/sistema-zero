import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  assertKidsBrowserFonts,
  loadKidsBrowserFonts,
} from '../../community-kids/tests/fixtures/kids-browser-fonts.mjs'

const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '../../..')
const kids = createRequire(resolve(root, 'packages/community-kids/package.json'))
const studio = createRequire(resolve(root, 'packages/studio/package.json'))
const { chromium } = studio('playwright-core')
const postcss = createRequire(kids.resolve('@tailwindcss/postcss'))('postcss')
const cssPath = resolve(root, 'packages/community-kids/src/app/globals.css')
const css = (
  await postcss([
    kids('@tailwindcss/postcss')({ base: resolve(root, 'packages/community-kids') }),
  ]).process(readFileSync(cssPath, 'utf8'), { from: cssPath })
).css
const fonts = await loadKidsBrowserFonts()
const temp = mkdtempSync(join(tmpdir(), 'sz-activity-labs-'))
const artifacts =
  process.env.SZ_LAB_ARTIFACTS ?? resolve(root, '.cache/fase1-familias/laboratorios')
mkdirSync(artifacts, { recursive: true })
const catalog = JSON.parse(
  readFileSync(resolve(root, 'packages/core/src/activity-labs/catalog-data.json'), 'utf8'),
)
let server, browser, page
const errors = [],
  checks = []
try {
  execFileSync(
    process.env.SZ_BUN ?? 'bun',
    [
      'build',
      'tests/fixtures/activity-labs-browser.tsx',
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
  server = createServer((request, response) => {
    const path = new URL(request.url, 'http://local').pathname
    if (fonts.assets.has(path)) {
      response.writeHead(200, { 'content-type': 'font/woff2' })
      return response.end(fonts.assets.get(path))
    }
    if (path === '/fixture.js') {
      response.writeHead(200, { 'content-type': 'text/javascript' })
      return response.end(js)
    }
    if (path === '/style.css') {
      response.writeHead(200, { 'content-type': 'text/css' })
      return response.end(fonts.css + css)
    }
    if (path.startsWith('/api/')) {
      response.writeHead(404, { 'content-type': 'application/json' })
      return response.end('{}')
    }
    response.writeHead(200, { 'content-type': 'text/html' })
    response.end(
      '<!doctype html><html lang="pt-BR" data-sz-palette="blue"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body class="min-h-screen bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>',
    )
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox'],
    ...(process.env.SZ_CHECK_CHROMIUM ? { executablePath: process.env.SZ_CHECK_CHROMIUM } : {}),
  })
  page = await browser.newPage({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.setDefaultTimeout(15000)
  await page.goto(`http://127.0.0.1:${server.address().port}`)
  await page.getByRole('heading', { name: 'Organize para contar', exact: true }).first().waitFor()
  await assertKidsBrowserFonts(page)
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    for (const family of catalog.families) {
      const key = `${family.family}.${family.modes[0].id}`
      await page.getByLabel('Modelo da prova', { exact: true }).selectOption(key)
      await page.locator(`[data-mode="${key}"] [aria-label="Montagem do laboratório"]`).waitFor()
      await page.getByText('Preparando a ferramenta…', { exact: true }).waitFor({ state: 'hidden' })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
        `Overflow ${family.family} com ${width}px`,
      )
      const targets = await page
        .locator('[data-testid="investigation"] button:visible')
        .evaluateAll((buttons) =>
          buttons.map((button) => ({
            name: button.getAttribute('aria-label') ?? button.textContent,
            height: button.getBoundingClientRect().height,
          })),
        )
      assert(
        targets.every((button) => button.height >= 43.5),
        `Alvo menor que 44px: ${family.family} ${JSON.stringify(targets.filter((button) => button.height < 43.5))}`,
      )
      if (family.family === 'L19') {
        const sectionColor = await page
          .locator('[data-testid="investigation"] svg polygon[stroke*="--sz-yellow"]')
          .first()
          .evaluate((section) => getComputedStyle(section).stroke)
        assert.equal(
          sectionColor,
          'rgb(255, 192, 46)',
          'A seção do sólido preserva o amarelo da marca.',
        )
      }
      checks.push({ family: family.family, width, overflow: false, targets: targets.length })
      if ([1440, 390].includes(width) && ['L01', 'L11', 'L19'].includes(family.family))
        await page.screenshot({
          path: join(artifacts, `laboratorio-${family.family}-${width}.png`),
          fullPage: true,
        })
    }
  }
  await page.getByLabel('Modelo da prova', { exact: true }).selectOption('L01.agrupar-e-contar')
  const group = page.getByRole('button', { name: 'Aumentar Fichas em cada grupo', exact: true })
  await group.focus()
  await page.keyboard.press('Enter')
  await page.getByText('Fichas em cada grupo: 5', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Desfazer mudança', exact: true }).click()
  await page.getByText('Fichas em cada grupo: 4', { exact: true }).waitFor()
  const summary = page.getByText('17 fichas = 4 grupos de 4 + 1 soltas.', { exact: true })
  await summary.waitFor()
  await page.getByLabel('Ocultar resultados durante a avaliação', { exact: true }).check()
  await summary.waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Novo caso', exact: true }).click()
  await page.getByText('Fichas da primeira coleção: 23', { exact: true }).waitFor()
  assert.deepEqual(errors, [])
  writeFileSync(
    join(artifacts, 'resultado.json'),
    JSON.stringify(
      {
        checks,
        keyboard: true,
        undo: true,
        hiddenResults: true,
        transfer: true,
        fonts: fonts.proofs,
        solidSectionColor: 'rgb(255, 192, 46)',
        errors,
      },
      null,
      2,
    ),
  )
  console.log(
    `Laboratórios: ${checks.length} verificações de layout, 19 famílias, 3 larguras, fontes Kids, teclado, desfazer e novo caso aprovados.`,
  )
} catch (error) {
  if (page) {
    await page.screenshot({ path: join(artifacts, 'falha.png'), fullPage: true })
    writeFileSync(join(artifacts, 'falha.html'), await page.content())
  }
  throw error
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  rmSync(temp, { recursive: true, force: true })
}
