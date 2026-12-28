/**
 * A página "Missões do computador" num Chromium: joga uma missão até o fim, confere as abas, a
 * cópia e o Voltar, mede cortes e tira as fotos. `node tests/missoes-browser.mjs [pasta das fotos]`.
 */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadConsoleBrowserFonts } from './fixtures/console-browser-fonts.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const pacote = resolve(here, '..')
const admin = createRequire(join(pacote, 'package.json'))
const { chromium } = createRequire(resolve(pacote, '../studio/package.json'))('playwright-core')
const postcss = createRequire(admin.resolve('@tailwindcss/postcss'))('postcss')
const fotos = resolve(process.argv[2] ?? join(pacote, '../../.cache/missoes-do-admin'))
mkdirSync(fotos, { recursive: true })
const fonts = await loadConsoleBrowserFonts()
const from = join(pacote, 'src/app/globals.css')
const { css } = await postcss([admin('@tailwindcss/postcss')({ base: pacote })]).process(
  readFileSync(from, 'utf8'),
  { from },
)
const temp = mkdtempSync(join(tmpdir(), 'sz-missoes-'))
const TIPOS = { '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp' }
let server
let browser
try {
  execFileSync(
    'bun',
    [
      ...['build', 'tests/fixtures/missoes-browser.tsx', '--target', 'browser', '--splitting'],
      ...['--define', 'process.env={"NODE_ENV":"production"}', '--outdir', temp],
    ],
    { cwd: pacote, stdio: 'pipe' },
  )
  server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://local')
    const mandar = (tipo, corpo) => {
      res.writeHead(200, { 'content-type': tipo })
      res.end(corpo)
    }
    if (fonts.assets.has(pathname)) return mandar('font/woff2', fonts.assets.get(pathname))
    if (pathname === '/estilo.css') return mandar('text/css', css + fonts.css)
    const tipo = TIPOS[extname(pathname)]
    if (tipo)
      try {
        // O Zappy mora no pacote `edisvg`; o app copia para o `public` ao compilar.
        const arquivo = pathname.startsWith('/edisvg/')
          ? join(pacote, '../edisvg/assets', pathname.slice(8))
          : join(tipo === 'image/webp' ? join(pacote, 'public') : temp, pathname)
        return mandar(tipo, readFileSync(arquivo))
      } catch {
        res.writeHead(404)
        return res.end()
      }
    mandar(
      'text/html',
      '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/estilo.css"></head><body><div id="root"></div><script type="module" src="/missoes-browser.js"></script></body></html>',
    )
  })
  await new Promise((pronto) => server.listen(0, '127.0.0.1', pronto))
  const base = `http://127.0.0.1:${server.address().port}`
  browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
  const erros = []
  for (const [largura, altura] of [
    [1440, 1000],
    [820, 1180],
    [390, 844],
  ]) {
    const contexto = await browser.newContext({
      viewport: { width: largura, height: altura },
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    const page = await contexto.newPage()
    page.on('pageerror', (e) => erros.push(`${largura}: ${e.message}`))
    page.on('response', (r) => r.ok() || erros.push(`${largura}: ${r.status()} ${r.url()}`))
    const foto = async (nome) => {
      const sobra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      assert.ok(sobra <= 0, `${nome} em ${largura}: ${sobra}px para fora da tela`)
      // As cores das abas e dos botões mudam aos poucos: a foto espera.
      await page.waitForTimeout(250)
      await page.screenshot({ path: join(fotos, `${nome}-${largura}.png`), fullPage: true })
    }
    await page.goto(`${base}/admin`)
    await page.getByText(/^\d+ missões$/).waitFor()
    await foto('1-missoes')
    await page.getByLabel('Buscar').fill('MAPA')
    const testar = page.getByRole('button', { name: /^Testar / }).first()
    await testar.click()
    await page.locator('.kz-computador').waitFor()
    await foto('2-testar')
    await page.getByRole('button', { name: 'Conferir', exact: true }).first().click()
    await page.getByText('Pronta para usar').waitFor()
    await foto('3-conferir')
    await page.getByRole('button', { name: 'Usar na aula' }).first().click()
    await page.getByRole('button', { name: 'Copiar interação' }).click()
    await page.getByText('Interação copiada.').waitFor()
    const copiada = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()))
    assert.equal(copiada.kind, 'faisca_game')
    assert.equal(copiada.config.id, copiada.solution.id)
    await foto('5-usar')
    // O Voltar do navegador anda pelas abas, e a busca continua como estava.
    await page.goBack()
    await page.getByText('Pronta para usar').waitFor()
    await page.getByRole('button', { name: 'Voltar às missões' }).click()
    assert.equal(await page.getByLabel('Buscar').inputValue(), 'MAPA')
    // Cada faixa abre com a cara dela.
    for (const faixa of ['Faísca', 'Realizador']) {
      await page.getByRole('button', { name: faixa, exact: true }).click()
      await page.getByLabel('Buscar').fill('')
      await page.getByText(/^\d+ missões$/).waitFor()
      await page
        .getByRole('button', { name: /^Testar / })
        .first()
        .click()
      await page.locator('.kz-computador').waitFor()
      await foto(`6-${faixa === 'Faísca' ? 'faisca' : 'realizador'}`)
      await page.getByRole('button', { name: 'Voltar às missões' }).click()
    }
    await page.goto(`${base}/admin/problema`)
    await page.getByText('Revise os dados e a solução desta missão.').waitFor()
    await foto('4-problema')
    await contexto.close()
  }
  assert.deepEqual(erros, [])
  console.log(`as missões do Admin em três tamanhos: tudo certo. Fotos em ${fotos}`)
} finally {
  await browser?.close()
  server?.close()
  rmSync(temp, { recursive: true, force: true })
}
