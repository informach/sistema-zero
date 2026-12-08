import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  assertConsoleBrowserFonts,
  loadConsoleBrowserFonts,
} from './fixtures/console-browser-fonts.mjs'

const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '../../..')
const admin = createRequire(new URL('../package.json', import.meta.url))
const studio = createRequire(new URL('../../studio/package.json', import.meta.url))
const { chromium } = studio('playwright-core')
const postcss = createRequire(admin.resolve('@tailwindcss/postcss'))('postcss')
const fonts = await loadConsoleBrowserFonts()
const from = resolve(here, '../src/app/globals.css')
const css =
  (
    await postcss([admin('@tailwindcss/postcss')({ base: resolve(here, '..') })]).process(
      readFileSync(from, 'utf8'),
      { from },
    )
  ).css + fonts.css
const temp = mkdtempSync(join(tmpdir(), 'sz-activity-manifests-'))
const artifacts =
  process.env.SZ_MANIFEST_ARTIFACTS ?? resolve(root, '.cache/fase1-familias/bibliotecas-manifestos')
mkdirSync(artifacts, { recursive: true })
let server, browser
const errors = [],
  proof = []
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/activity-manifests-browser.tsx',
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
  server = createServer((req, res) => {
    const path = new URL(req.url, 'http://local').pathname
    if (fonts.assets.has(path)) {
      res.writeHead(200, { 'content-type': 'font/woff2' })
      return res.end(fonts.assets.get(path))
    }
    if (path === '/style.css') {
      res.writeHead(200, { 'content-type': 'text/css' })
      return res.end(css)
    }
    if (path === '/fixture.js') {
      res.writeHead(200, { 'content-type': 'text/javascript' })
      return res.end(js)
    }
    if (/\.(webp|svg|png)$/.test(path)) {
      res.writeHead(404)
      return res.end()
    }
    res.writeHead(200, { 'content-type': 'text/html' })
    res.end(
      '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>',
    )
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  browser = await chromium.launch({
    headless: true,
    ...(process.env.SZ_CHECK_CHROMIUM ? { executablePath: process.env.SZ_CHECK_CHROMIUM } : {}),
    args: ['--no-sandbox'],
  })
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  page.setDefaultTimeout(15000)
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(`http://127.0.0.1:${server.address().port}/admin/bibliotecas`)
  await page.getByRole('heading', { name: 'Bibliotecas de atividades', exact: true }).waitFor()
  await assertConsoleBrowserFonts(page)
  await page
    .getByRole('button', { name: 'Explorador: descobertas em família', exact: true })
    .click()
  await page.getByRole('button', { name: 'Importar manifesto', exact: true }).click()
  const manifest = await page.evaluate(() => globalThis.__activityManifestExample)
  await page
    .getByLabel('Ou colar o conteúdo JSON', { exact: true })
    .fill(JSON.stringify(manifest, null, 2))
  await page.getByRole('button', { name: 'Conferir importação', exact: true }).click()
  await page.getByRole('region', { name: 'Prévia da importação' }).waitFor()
  assert.equal(
    await page.getByRole('button', { name: 'Aplicar importação', exact: true }).isDisabled(),
    true,
  )
  const groups = page.getByRole('group', { name: 'Como resolver este conflito?', exact: true })
  await groups
    .nth(0)
    .getByRole('radio', { name: 'Manter o que está no Admin', exact: false })
    .check()
  // Keyboard selection uses the native radio input. No dragging or pointer-only control.
  const replace = groups
    .nth(1)
    .getByRole('radio', { name: 'Usar o conteúdo do arquivo', exact: false })
  await replace.focus()
  await page.keyboard.press('Space')
  assert.equal(await replace.isChecked(), true)
  assert.equal(
    await page.getByRole('button', { name: 'Aplicar importação', exact: true }).isDisabled(),
    false,
  )
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      `Rolagem horizontal com ${width}px`,
    )
    const targets = await page
      .getByRole('region', { name: 'Prévia da importação' })
      .getByRole('radio')
      .evaluateAll((elements) =>
        elements.map((element) => element.closest('label').getBoundingClientRect().height),
      )
    assert(
      targets.every((height) => height >= 44),
      'Escolhas precisam de alvos de pelo menos 44px',
    )
    await page.screenshot({
      path: join(artifacts, `manifesto-conflito-${width}.png`),
      fullPage: true,
    })
    proof.push({ width, horizontalOverflow: false, choiceTargetsAtLeast44px: true })
  }
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.getByRole('button', { name: 'Aplicar importação', exact: true }).click()
  await page.getByText('Importação concluída', { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Abrir rascunho', exact: true }).click()
  await page.getByLabel('Título', { exact: true }).waitFor()
  assert.equal(await page.getByLabel('Título', { exact: true }).inputValue(), 'Organize os passos')
  await page.screenshot({
    path: join(artifacts, 'manifesto-editor-normal-1440.png'),
    fullPage: true,
  })
  const downloadReady = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Exportar atividade', exact: true }).click()
  const download = await downloadReady
  assert.equal(download.suggestedFilename(), 'atividade-organize-os-passos.manifesto.json')
  const calls = await page.evaluate(() => globalThis.__activityManifestRequests)
  assert.equal(calls.filter((call) => call.path === '/manifests/apply').length, 1)
  assert.equal(
    calls.some((call) => /\/(publish|reviews?)(\/|$)/.test(call.path)),
    false,
  )
  assert.deepEqual(errors, [])
  writeFileSync(
    join(artifacts, 'resultado.json'),
    `${JSON.stringify({ evidence: 'UI real do Admin com API simulada; SQL real em suíte separada', proof, keyboard: true, opensNormalEditor: true, exportsSavedActivity: true, noPublication: true, fonts: fonts.proofs, errors }, null, 2)}\n`,
  )
  console.log(
    `Manifestos: preview, conflitos, teclado, editor e exportação conferidos. Capturas: ${artifacts}`,
  )
} finally {
  await browser?.close()
  await new Promise((done) => (server ? server.close(done) : done()))
  rmSync(temp, { recursive: true, force: true })
}
