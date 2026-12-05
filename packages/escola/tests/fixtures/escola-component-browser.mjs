import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { basename, dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
// As letras do Escola são as do Kids e do Família (Baloo 2 e Nunito): a prova das fontes é a deles.
import {
  assertKidsBrowserFonts,
  loadKidsBrowserFonts,
} from '../../../community-kids/tests/fixtures/kids-browser-fonts.mjs'

/**
 * As telas reais do app Escola (A2) no Chromium, com o CSS e as fontes de verdade e um BFF falso
 * (`options.api` responde `/api/*`). Molde: `familia/tests/fixtures/familia-component-browser.mjs`.
 * O transporte é controlado: não qualifica o serviço das escolas, o Auth nem o SQL.
 *
 * Cada prova chama `capture(nome)` nos estados que importam: a tela sai em 1440 e 390 px (o
 * canvas e o celular), sem rolagem lateral, em `.cache/escola-telas/<artifacts>/`.
 */
export async function runEscolaScreenBrowser(options, verify) {
  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..'),
    root = resolve(appRoot, '../..'),
    requireApp = createRequire(join(appRoot, 'package.json')),
    requireStudio = createRequire(join(root, 'packages/studio/package.json')),
    { chromium } = requireStudio('playwright-core'),
    postcss = createRequire(requireApp.resolve('@tailwindcss/postcss'))('postcss'),
    // A folha que o app usa (A4): a gerada, com o tema das aulas atrás de `sz-lesson-ui`.
    cssPath = join(appRoot, 'src/app/globals.generated.css'),
    css = (
      await postcss([requireApp('@tailwindcss/postcss')({ base: appRoot })]).process(
        readFileSync(cssPath, 'utf8'),
        { from: cssPath },
      )
    ).css,
    fonts = await loadKidsBrowserFonts(),
    temp = mkdtempSync(join(tmpdir(), 'sz-escola-tela-')),
    artifacts = resolve(root, '.cache/escola-telas', options.artifacts),
    errors = [],
    requests = []
  assert.equal(dirname(artifacts), resolve(root, '.cache/escola-telas'))
  mkdirSync(artifacts, { recursive: true })
  writeFileSync(join(artifacts, 'fontes.json'), JSON.stringify(fonts.proofs, null, 2))
  let server, browser, page
  try {
    execFileSync(
      'bun',
      [
        'build',
        options.entry,
        '--target',
        'browser',
        '--define',
        'process.env={"NODE_ENV":"production"}',
        '--outdir',
        temp,
        '--entry-naming',
        'fixture.[ext]',
        // A4: a aula traz o Estúdio, o Pinta, o Molda e o Three.js. Com `splitting`, o que só abre
        // por `import()` vira pedaços servidos daqui, em vez de um arquivo único de quase 100 MB.
        ...(options.splitting
          ? [
              '--splitting',
              '--chunk-naming',
              'fixture-chunk-[hash].[ext]',
              '--asset-naming',
              'fixture-asset-[hash].[ext]',
            ]
          : ['--asset-naming', 'fixture-asset.[ext]']),
      ],
      { cwd: appRoot, stdio: 'pipe' },
    )
    const js = readFileSync(join(temp, 'fixture.js'))
    server = createServer(async (request, response) => {
      const url = new URL(request.url, 'http://local')
      requests.push(`${request.method} ${request.url}`)
      const send = (body, status = 200, headers = {}) => {
        if (response.destroyed) return
        response.writeHead(status, {
          'content-type': 'application/json',
          'cache-control': 'private, no-store',
          ...headers,
        })
        response.end(
          typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body),
        )
      }
      try {
        if (url.pathname.startsWith('/api/')) return await options.api(request, url, send)
        if (url.pathname === '/fixture.js') {
          response.writeHead(200, { 'content-type': 'text/javascript' })
          return response.end(js)
        }
        const piece = /^\/(fixture-(?:chunk|asset)-[\w-]+\.[a-z0-9]+)$/.exec(url.pathname)?.[1]
        if (options.splitting && piece && existsSync(join(temp, piece))) {
          const type =
            {
              '.js': 'text/javascript',
              '.css': 'text/css',
              '.wasm': 'application/wasm',
              '.json': 'application/json',
              '.svg': 'image/svg+xml',
              '.png': 'image/png',
            }[extname(piece)] ?? 'application/octet-stream'
          response.writeHead(200, { 'content-type': type })
          return response.end(readFileSync(join(temp, piece)))
        }
        if (url.pathname === '/style.css') {
          response.writeHead(200, { 'content-type': 'text/css' })
          return response.end(fonts.css + css)
        }
        if (fonts.assets.has(url.pathname)) {
          response.writeHead(200, { 'content-type': 'font/woff2' })
          return response.end(fonts.assets.get(url.pathname))
        }
        const publicRoot = resolve(appRoot, 'public'),
          publicFile = resolve(publicRoot, `.${url.pathname}`),
          mime = { '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' }[
            extname(publicFile)
          ]
        if (
          mime &&
          publicFile.startsWith(publicRoot + sep) &&
          existsSync(publicFile) &&
          statSync(publicFile).isFile()
        ) {
          response.writeHead(200, { 'content-type': mime })
          return response.end(readFileSync(publicFile))
        }
        // Como o <html> do `app/layout.tsx`: a marca do Escola com a paleta azul fixa.
        response.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' })
        response.end(
          `<!doctype html><html lang="pt-BR" data-sz-system="escola" data-sz-palette="blue"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground font-sans"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`,
        )
      } catch (cause) {
        errors.push(cause)
        send({ error: { code: 'FIXTURE_ERROR' } }, 500)
      }
    })
    await new Promise((done) => server.listen(0, '127.0.0.1', done))
    const origin = `http://127.0.0.1:${server.address().port}`
    browser = await chromium.launch({ headless: true })
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
      permissions: ['clipboard-read', 'clipboard-write'],
      reducedMotion: 'reduce',
      acceptDownloads: true,
    })
    page = await context.newPage()
    page.setDefaultTimeout(15000)
    page.on('pageerror', (cause) => errors.push(cause))
    async function capture(name) {
      for (const width of [1440, 390]) {
        await page.setViewportSize({ width, height: 1000 })
        await assertKidsBrowserFonts(page)
        assert.equal(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          true,
          `rolagem lateral em ${name} com ${width}px`,
        )
        await page.screenshot({
          path: join(artifacts, `${name}-${width}.png`),
          fullPage: true,
          animations: 'disabled',
        })
      }
      await page.setViewportSize({ width: 1440, height: 1000 })
    }
    await page.goto(`${origin}/${options.path ?? ''}`)
    await verify({ page, origin, artifacts, requests, capture })
    assert.deepEqual(errors, [])
  } catch (cause) {
    if (page) {
      await page.screenshot({ path: join(artifacts, 'falha.png'), fullPage: true })
      writeFileSync(join(artifacts, 'falha.html'), await page.content())
    }
    throw cause
  } finally {
    await browser?.close()
    server?.closeAllConnections()
    server?.close()
    assert.equal(dirname(temp), tmpdir())
    assert.equal(basename(temp).startsWith('sz-escola-tela-'), true)
    rmSync(temp, { recursive: true, force: true })
  }
}

/** O corpo JSON do pedido do navegador. */
export async function bodyOf(request) {
  let raw = ''
  for await (const chunk of request) raw += chunk
  return raw ? JSON.parse(raw) : null
}
