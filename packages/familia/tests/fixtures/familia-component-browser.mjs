import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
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
import { gzipSync } from 'node:zlib'
// As mesmas letras do Kids (Baloo 2 e Nunito, `src/lib/lesson-fonts.ts`): a prova das fontes é a dele.
import {
  assertKidsBrowserFonts,
  loadKidsBrowserFonts,
} from '../../../community-kids/tests/fixtures/kids-browser-fonts.mjs'
import { varrerLarguras } from './larguras.mjs'

/**
 * Real components, fonts and CSS of the Família app (the parents' area moved from Kids in 12/2026,
 * modelled on `community-kids/tests/fixtures/kids-component-browser.mjs`). Transport fixtures do
 * not qualify Auth or SQL behavior.
 */
export async function runFamiliaComponentBrowser(options, verify) {
  const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..'),
    root = resolve(appRoot, '../..'),
    requireApp = createRequire(join(appRoot, 'package.json')),
    requireStudio = createRequire(join(root, 'packages/studio/package.json')),
    engine = requireStudio('playwright-core')[options.browser ?? 'chromium'],
    postcss = createRequire(requireApp.resolve('@tailwindcss/postcss'))('postcss'),
    // `css: 'generated'`: o CSS de produção (`globals.generated.css`, com o tema da aula do Kids,
    // que o `layout.tsx` importa). Por padrão, o `globals.css` (sem o tema da aula).
    cssPath = join(
      appRoot,
      options.css === 'generated' ? 'src/app/globals.generated.css' : 'src/app/globals.css',
    ),
    css = (
      await postcss([requireApp('@tailwindcss/postcss')({ base: appRoot })]).process(
        readFileSync(cssPath, 'utf8'),
        { from: cssPath },
      )
    ).css,
    fonts = await loadKidsBrowserFonts(),
    temp = mkdtempSync(join(tmpdir(), 'sz-familia-component-')),
    // `cache`: a pasta das fotos em `.cache/` (a da frente; por padrão, a da fase 1 das famílias).
    cache = resolve(root, '.cache', options.cache ?? 'fase1-familias'),
    artifacts = resolve(cache, options.artifacts),
    errors = [],
    requests = []
  assert.equal(dirname(cache), resolve(root, '.cache'))
  assert.equal(dirname(artifacts), cache)
  mkdirSync(artifacts, { recursive: true })
  writeFileSync(join(artifacts, 'fontes.json'), JSON.stringify(fonts.proofs, null, 2))
  let server, browser, page
  try {
    execFileSync(
      'bun',
      [
        'build',
        options.entry,
        // A medição em rede limitada precisa manter o PDF sob demanda, como no Next.
        ...(options.measureNetwork ? ['--minify', '--splitting'] : []),
        '--target',
        'browser',
        '--define',
        'process.env={"NODE_ENV":"production"}',
        // Pasta, não arquivo: um componente que importa o próprio CSS (o editor de texto do
        // fórum) gera `fixture.css` ao lado, servido depois do CSS do app.
        '--outdir',
        temp,
        '--entry-naming',
        'fixture.[ext]',
        '--asset-naming',
        'fixture-asset.[ext]',
      ],
      { cwd: appRoot, stdio: 'pipe' },
    )
    const assets = new Map()
    function asset(path, type, body) {
      assets.set(path, { type, body, gzip: options.measureNetwork ? gzipSync(body) : undefined })
    }
    for (const name of readdirSync(temp).filter((file) => file.endsWith('.js'))) {
      asset('/' + name, 'text/javascript', readFileSync(join(temp, name)))
    }
    for (const [path, body] of fonts.assets) asset(path, 'font/woff2', body)
    const ownCss = existsSync(join(temp, 'fixture.css'))
      ? readFileSync(join(temp, 'fixture.css'), 'utf8')
      : ''
    asset('/style.css', 'text/css', fonts.css + css + ownCss)
    server = createServer(async (request, response) => {
      const url = new URL(request.url, 'http://local')
      requests.push(request.url)
      // `headers`: só os cabeçalhos extras de uma resposta (o `retry-after` da pausa, lote V6).
      const send = (body, status = 200, headers = {}) => {
        if (response.destroyed) return
        response.writeHead(status, {
          'content-type': 'application/json',
          'cache-control': 'private, no-store',
          ...headers,
        })
        response.end(JSON.stringify(body))
      }
      try {
        if (url.pathname.startsWith('/api/') || options.apiPaths?.includes(url.pathname))
          return await options.api(request, url, send)
        const entry = assets.get(url.pathname)
        if (entry) {
          const gzip =
            entry.gzip &&
            request.headers['accept-encoding']?.split(',').some((v) => v.trim() === 'gzip')
          response.writeHead(200, {
            'content-type': entry.type,
            ...(entry.gzip ? { vary: 'Accept-Encoding' } : {}),
            ...(gzip ? { 'content-encoding': 'gzip' } : {}),
          })
          return response.end(gzip ? entry.gzip : entry.body)
        }
        if (url.pathname.startsWith('/fonts/')) {
          const base = resolve(appRoot, 'public'),
            file = resolve(base, `.${url.pathname}`)
          if (file.startsWith(base + sep) && existsSync(file)) {
            response.writeHead(200, { 'content-type': 'font/woff2' })
            return response.end(readFileSync(file))
          }
          response.writeHead(404)
          return response.end()
        }
        const publicRoot = resolve(appRoot, 'public'),
          publicFile = resolve(publicRoot, `.${url.pathname}`),
          mime = {
            '.png': 'image/png',
            '.jpg': 'image/jpeg',
            '.webp': 'image/webp',
            '.svg': 'image/svg+xml',
            '.ico': 'image/x-icon',
          }[extname(publicFile)]
        if (
          mime &&
          publicFile.startsWith(publicRoot + sep) &&
          existsSync(publicFile) &&
          statSync(publicFile).isFile()
        ) {
          response.writeHead(200, { 'content-type': mime })
          return response.end(readFileSync(publicFile))
        }
        // `data-sz-system="familia"` e `data-band="realizador"`: como no <html> do `app/layout.tsx`.
        // Sem eles os papéis do Família (`@sistemazero/ui/system-familia.css`) e as regras do
        // Realizador das folhas compartilhadas somem.
        response.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' })
        response.end(
          `<!doctype html><html lang="pt-BR" data-sz-system="familia" data-band="realizador"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="sz-session" content="${options.sessionId}"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`,
        )
      } catch (cause) {
        errors.push(cause)
        send({ error: { code: 'FIXTURE_ERROR' } }, 500)
      }
    })
    await new Promise((done) => server.listen(0, '127.0.0.1', done))
    const origin = `http://127.0.0.1:${server.address().port}`
    browser = await engine.launch({
      headless: true,
      executablePath:
        !options.browser || options.browser === 'chromium'
          ? process.env.QA_CHROMIUM_PATH
          : undefined,
    })
    const context = await browser.newContext({
      viewport: { width: 1024, height: 1000 },
      permissions:
        !options.browser || options.browser === 'chromium'
          ? ['clipboard-read', 'clipboard-write']
          : [],
      reducedMotion: 'reduce',
    })
    page = await context.newPage()
    page.setDefaultTimeout(15000)
    page.on('pageerror', (cause) => errors.push(cause))
    const larguras = process.env.FAMILIA_LARGURAS ? varrerLarguras(page, artifacts) : []
    await verify({
      page,
      origin,
      artifacts,
      requests,
      assertFonts: () => assertKidsBrowserFonts(page),
    })
    assert.deepEqual(errors, [])
    assert.equal(larguras.length, 0, 'Há tela com defeito em alguma largura. Veja as linhas acima.')
  } catch (cause) {
    if (page && !page.isClosed()) {
      try {
        await page.screenshot({ path: join(artifacts, 'falha.png'), fullPage: true })
        writeFileSync(join(artifacts, 'falha.html'), await page.content())
      } catch (error) {
        console.error('Falha ao guardar a tela', error)
      }
    }
    throw cause
  } finally {
    await browser?.close()
    server?.closeAllConnections()
    server?.close()
    assert.equal(dirname(temp), tmpdir())
    assert.equal(basename(temp).startsWith('sz-familia-component-'), true)
    rmSync(temp, { recursive: true, force: true })
  }
}
