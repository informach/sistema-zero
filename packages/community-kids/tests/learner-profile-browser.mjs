import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertKidsBrowserFonts, loadKidsBrowserFonts } from './fixtures/kids-browser-fonts.mjs'

// Componentes, modal e CSS reais. A fixture de transporte não substitui as provas Auth/SQL/BFF.
const here = dirname(fileURLToPath(import.meta.url)),
  kidsRoot = resolve(here, '..'),
  root = resolve(here, '../../..')
const kids = createRequire(new URL('../package.json', import.meta.url)),
  studio = createRequire(new URL('../../studio/package.json', import.meta.url)),
  { chromium } = studio('playwright-core'),
  postcss = createRequire(kids.resolve('@tailwindcss/postcss'))('postcss'),
  from = resolve(kidsRoot, 'src/app/globals.css'),
  css = (
    await postcss([kids('@tailwindcss/postcss')({ base: kidsRoot })]).process(
      readFileSync(from, 'utf8'),
      { from },
    )
  ).css
const fonts = await loadKidsBrowserFonts()
const temp = mkdtempSync(join(tmpdir(), 'sz-learner-profile-browser-')),
  artifacts = resolve(root, '.cache/fase1-familias/autoedicao-aluno')
mkdirSync(artifacts, { recursive: true })
writeFileSync(join(artifacts, 'fontes.json'), JSON.stringify(fonts.proofs, null, 2))
const sessionId = '22222222-2222-4222-8222-222222222222',
  profileId = '11111111-1111-4111-8111-111111111111',
  errors = [],
  commands = [],
  receipts = new Map()
let state = {
    profileId,
    detailsVersion: 7,
    authorizationVersion: 3,
    label: 'Fada Azul',
    publicNickname: 'Fada Azul',
    whatsapp: null,
    identityConfirmed: true,
  },
  failRead = true,
  loseResponse = true,
  forceConflict = false,
  server,
  browser,
  page
try {
  execFileSync(
    'bun',
    [
      'build',
      'tests/fixtures/learner-profile-browser.tsx',
      '--target',
      'browser',
      '--define',
      'process.env={"NODE_ENV":"production"}',
      '--outfile',
      join(temp, 'fixture.js'),
    ],
    { cwd: kidsRoot, stdio: 'pipe' },
  )
  const js = readFileSync(join(temp, 'fixture.js'))
  server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://local'),
      send = (body, status = 200) => {
        res.writeHead(status, { 'content-type': 'application/json' })
        res.end(JSON.stringify(body))
      }
    try {
      if (url.pathname === '/api/study/profile') {
        assert.equal(req.headers['x-sz-session'], sessionId)
        if (req.method === 'GET') {
          if (failRead) {
            failRead = false
            return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
          }
          return send(state)
        }
        assert.equal(req.method, 'PATCH')
        const chunks = []
        for await (const chunk of req) chunks.push(chunk)
        const command = JSON.parse(Buffer.concat(chunks).toString())
        commands.push(command)
        assert.equal(command.expectedAuthorizationVersion, 3)
        assert.equal('profileId' in command, false)
        if (forceConflict) {
          forceConflict = false
          state = {
            ...state,
            detailsVersion: state.detailsVersion + 1,
            publicNickname: 'Estrela Azul',
          }
          return send({ error: { code: 'PROFILE_DETAILS_VERSION_CONFLICT' } }, 409)
        }
        const replay = receipts.get(command.requestId)
        if (!replay) {
          assert.equal(command.expectedDetailsVersion, state.detailsVersion)
          state = { ...state, ...command.changes, detailsVersion: state.detailsVersion + 1 }
          receipts.set(command.requestId, {
            requestId: command.requestId,
            profileId,
            detailsVersion: state.detailsVersion,
          })
        }
        if (loseResponse) {
          loseResponse = false
          // Headers confirmados + corpo interrompido: evita retry HTTP transparente do Chromium.
          res.writeHead(200, { 'content-type': 'application/json', 'content-length': '1024' })
          res.flushHeaders()
          res.write('{')
          return setImmediate(() => res.destroy())
        }
        return send(receipts.get(command.requestId))
      }
      if (url.pathname === '/fixture.js') {
        res.writeHead(200, { 'content-type': 'text/javascript' })
        return res.end(js)
      }
      if (url.pathname === '/style.css') {
        res.writeHead(200, { 'content-type': 'text/css' })
        return res.end(fonts.css + css)
      }
      if (fonts.assets.has(url.pathname)) {
        res.writeHead(200, { 'content-type': 'font/woff2' })
        return res.end(fonts.assets.get(url.pathname))
      }
      if (url.pathname.startsWith('/fonts/')) {
        const base = resolve(kidsRoot, 'public'),
          file = resolve(base, `.${url.pathname}`)
        if (file.startsWith(base + sep) && existsSync(file)) {
          res.writeHead(200, { 'content-type': 'font/woff2' })
          return res.end(readFileSync(file))
        }
        res.writeHead(404)
        return res.end()
      }
      res.writeHead(200, { 'content-type': 'text/html' })
      res.end(
        `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="sz-session" content="${sessionId}"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`,
      )
    } catch (cause) {
      errors.push(String(cause))
      if (!res.headersSent) send({ error: { code: 'FIXTURE_FAILED' } }, 500)
      else res.destroy()
    }
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  browser = await chromium.launch({ headless: true })
  page = await browser.newPage({ viewport: { width: 1024, height: 900 } })
  page.setDefaultTimeout(15_000)
  page.on('pageerror', (cause) => errors.push(cause.message))
  await page.goto(`http://127.0.0.1:${server.address().port}/perfil`)
  await page.getByRole('button', { name: 'Mudar meu nome', exact: true }).click()
  await page.getByRole('button', { name: 'Tentar de novo', exact: true }).click()
  await page.getByLabel('Meu apelido', { exact: true }).waitFor()
  await assertKidsBrowserFonts(page)
  assert.equal(await page.getByLabel('Meu apelido', { exact: true }).inputValue(), 'Fada Azul')
  for (const width of [1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
    )
    const dialog = page.getByRole('dialog'),
      box = await dialog.boundingBox()
    assert.ok(box && box.x >= 0 && box.x + box.width <= width)
    await page.screenshot({ path: join(artifacts, `perfil-${width}.png`), fullPage: true })
  }
  const background = await page
    .getByRole('dialog')
    .evaluate((element) => getComputedStyle(element).backgroundColor)
  await page.emulateMedia({ colorScheme: 'dark' })
  assert.equal(
    await page.getByRole('dialog').evaluate((element) => getComputedStyle(element).backgroundColor),
    background,
  )
  await page.getByLabel('Meu apelido', { exact: true }).fill(' Raio   Verde ')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await page.getByRole('alert').filter({ hasText: 'Não guardou agora' }).waitFor()
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.deepEqual(commands[0], commands[1])
  assert.equal(state.publicNickname, 'Raio Verde')
  assert.equal(state.detailsVersion, 8)
  assert.equal(await page.evaluate(() => document.documentElement.dataset.refreshed), 'true')
  await page.getByRole('button', { name: 'Mudar meu nome', exact: true }).click()
  await page.getByLabel('Telefone, se quiser', { exact: true }).fill('11999990000')
  forceConflict = true
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await page.getByRole('button', { name: 'Tentar de novo', exact: true }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Guardar', exact: true }).count(), 0)
  await page.screenshot({ path: join(artifacts, 'conflito-320.png'), fullPage: true })
  await page.getByRole('button', { name: 'Tentar de novo', exact: true }).click()
  // O campo de antes ainda está na tela por um instante: o Guardar só volta com o nome relido.
  await page.getByRole('button', { name: 'Guardar', exact: true, disabled: false }).waitFor()
  assert.equal(await page.getByLabel('Meu apelido', { exact: true }).inputValue(), 'Estrela Azul')
  await page.getByLabel('Telefone, se quiser', { exact: true }).fill('11999990000')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
  assert.equal(commands.at(-1).expectedDetailsVersion, 9)
  assert.equal(state.detailsVersion, 10)
  assert.deepEqual(errors, [])
  console.log(
    'OK: modal Kids em cinco larguras, identidade preservada com preferência escura, erro de leitura, resposta perdida com nonce estável, conflito e releitura explícita.',
  )
} catch (cause) {
  if (page) {
    await page.screenshot({ path: join(artifacts, 'falha.png'), fullPage: true })
    writeFileSync(join(artifacts, 'falha.html'), await page.content())
    writeFileSync(join(artifacts, 'pedidos-fixture.json'), JSON.stringify(commands, null, 2))
  }
  throw cause
} finally {
  await browser?.close()
  server?.closeAllConnections()
  server?.close()
  assert.equal(dirname(temp), tmpdir())
  rmSync(temp, { recursive: true, force: true })
}
