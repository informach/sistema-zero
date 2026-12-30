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
import { assertKidsBrowserFonts, loadKidsBrowserFonts } from './kids-browser-fonts.mjs'

/** Real components, fonts and CSS; transport fixtures do not qualify Auth or SQL behavior. */
export async function runKidsComponentBrowser(options, verify) {
  const kidsRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..'),
    root = resolve(kidsRoot, '../..'),
    requireKids = createRequire(join(kidsRoot, 'package.json')),
    requireStudio = createRequire(join(root, 'packages/studio/package.json')),
    { chromium } = requireStudio('playwright-core'),
    postcss = createRequire(requireKids.resolve('@tailwindcss/postcss'))('postcss'),
    cssPath = join(kidsRoot, 'src/app/globals.css'),
    css = (
      await postcss([requireKids('@tailwindcss/postcss')({ base: kidsRoot })]).process(
        readFileSync(cssPath, 'utf8'),
        { from: cssPath },
      )
    ).css,
    fonts = await loadKidsBrowserFonts(),
    temp = mkdtempSync(join(tmpdir(), 'sz-kids-component-')),
    artifacts = resolve(root, '.cache/fase1-familias', options.artifacts),
    errors = [],
    requests = [],
    /** Cada pedido ao BFF falso e o que ele respondeu (`status: null` = ainda sem resposta). */
    apiCalls = []
  assert.equal(dirname(artifacts), resolve(root, '.cache/fase1-familias'))
  mkdirSync(artifacts, { recursive: true })
  writeFileSync(join(artifacts, 'fontes.json'), JSON.stringify(fonts.proofs, null, 2))
  let server, browser, page
  try {
    // O mesmo acervo verificado do build: os posters têm hash e não vivem no public versionado.
    execFileSync('bun', ['--no-env-file', '../edisvg/scripts/sync-assets.ts', 'public'], {
      cwd: kidsRoot,
      stdio: 'pipe',
      windowsHide: true,
    })
    // Revisão do C2: `--outdir` com o nome fixo da entrada. O player do tablet traz o Estúdio, que
    // importa CSS (Monaco, xterm): com `--outfile` o CSS e o JS caíam no mesmo arquivo e o
    // `bun build` recusava ("Multiple files share the same output path").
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
        // `emPartes`: o que a tela só carrega depois (o Estúdio, por exemplo) sai do arquivo que toda
        // página lê. Na jornada, cada uma das ~900 telas relia 118 MB.
        ...(options.emPartes ? ['--splitting', '--chunk-naming', 'parte-[hash].[ext]'] : []),
      ],
      { cwd: kidsRoot, stdio: 'pipe' },
    )
    const js = readFileSync(join(temp, 'fixture.js')),
      bundledCss = existsSync(join(temp, 'fixture.css'))
        ? readFileSync(join(temp, 'fixture.css'), 'utf8')
        : '',
      bundledAssets = {
        '.ttf': 'font/ttf',
        '.woff': 'font/woff',
        '.woff2': 'font/woff2',
        '.svg': 'image/svg+xml',
        '.png': 'image/png',
        '.js': 'text/javascript',
      },
      // O nome da parte muda com o conteúdo: o navegador lê uma vez e reaproveita.
      // O servidor de cada prova tem porta própria e o JS e o CSS não mudam entre telas.
      // O Convívio inclui o Estúdio (56 MB) e o Bun 1.3.11 não consegue separar suas partes.
      guardar = options.emPartes || options.cacheEstatico ? { 'cache-control': 'max-age=3600' } : {}
    server = createServer(async (request, response) => {
      const url = new URL(request.url, 'http://local')
      requests.push(request.url)
      const call = url.pathname.startsWith('/api/')
        ? { method: request.method, path: url.pathname, status: null, code: null }
        : null
      if (call) apiCalls.push(call)
      // `headers`: só os cabeçalhos extras de uma resposta (o `retry-after` da pausa, lote V6).
      const send = (body, status = 200, headers = {}) => {
        if (call) {
          call.status = status
          call.code = body?.error?.code ?? null
        }
        if (response.destroyed) return
        response.writeHead(status, {
          'content-type': 'application/json',
          'cache-control': 'private, no-store',
          ...headers,
        })
        response.end(Buffer.isBuffer(body) ? body : JSON.stringify(body))
      }
      try {
        if (url.pathname.startsWith('/api/')) return await options.api(request, url, send)
        if (url.pathname === '/fixture.js') {
          response.writeHead(200, { 'content-type': 'text/javascript', ...guardar })
          return response.end(js)
        }
        if (url.pathname === '/style.css') {
          response.writeHead(200, { 'content-type': 'text/css', ...guardar })
          return response.end(fonts.css + css + bundledCss)
        }
        // O que o CSS do pacote referencia (as fontes de ícones do Monaco, por exemplo).
        const bundled = join(temp, basename(url.pathname)),
          bundledMime = bundledAssets[extname(bundled)]
        if (
          bundledMime &&
          url.pathname === `/${basename(url.pathname)}` &&
          basename(url.pathname) !== 'fixture.js' &&
          existsSync(bundled) &&
          statSync(bundled).isFile()
        ) {
          response.writeHead(200, { 'content-type': bundledMime, ...guardar })
          return response.end(readFileSync(bundled))
        }
        if (fonts.assets.has(url.pathname)) {
          response.writeHead(200, { 'content-type': 'font/woff2' })
          return response.end(fonts.assets.get(url.pathname))
        }
        if (url.pathname.startsWith('/fonts/')) {
          const base = resolve(kidsRoot, 'public'),
            file = resolve(base, `.${url.pathname}`)
          if (file.startsWith(base + sep) && existsSync(file)) {
            response.writeHead(200, { 'content-type': 'font/woff2' })
            return response.end(readFileSync(file))
          }
          response.writeHead(404)
          return response.end()
        }
        const publicRoot = resolve(kidsRoot, 'public'),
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
        if (mime) {
          response.writeHead(404)
          return response.end()
        }
        response.writeHead(200, { 'content-type': 'text/html', 'cache-control': 'no-store' })
        response.end(
          `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="sz-session" content="${options.sessionId}"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>`,
        )
      } catch (cause) {
        errors.push(cause)
        send({ error: { code: 'FIXTURE_ERROR' } }, 500)
      }
    })
    await new Promise((done) => server.listen(0, '127.0.0.1', done))
    const origin = `http://127.0.0.1:${server.address().port}`
    browser = await chromium.launch({ headless: true })
    // Cada página nova tem as preferências só dela: a prova que abre várias ao mesmo tempo não as mistura.
    const novaPagina = async () => {
      const context = await browser.newContext({
        viewport: { width: 1024, height: 1000 },
        permissions: ['clipboard-read', 'clipboard-write'],
        reducedMotion: 'reduce',
      })
      // Do contexto: a prova que abre outras páginas também mostra os erros delas.
      context.on('weberror', (erro) => errors.push(erro.error()))
      const nova = await context.newPage()
      nova.setDefaultTimeout(15000)
      return nova
    }
    page = await novaPagina()
    await verify({
      page,
      novaPagina,
      origin,
      artifacts,
      requests,
      assertFonts: () => assertKidsBrowserFonts(page),
    })
    assert.deepEqual(errors, [])
  } catch (cause) {
    // A falha se explica no log do CI: o texto visível da página e os pedidos ao BFF falso que não
    // tiveram resposta de uma rota (sem resposta ou com erro, como o 503 de fora da prova).
    const visible = page
      ? await page
          .evaluate(() => document.body?.innerText ?? '')
          .catch((reason) => `(texto indisponível: ${reason?.message ?? reason})`)
      : '(a página não abriu)'
    const unanswered = apiCalls
      .filter((call) => call.status === null || call.status >= 400)
      .map(
        (call) =>
          `  ${call.method} ${call.path} -> ${call.status === null ? 'sem resposta' : `${call.status}${call.code ? ` ${call.code}` : ''}`}`,
      )
    console.error(
      [
        `[${options.artifacts}] a prova falhou: ${String(cause?.message ?? cause).split('\n')[0]}`,
        // As provas que juntam as falhas numa lista (deepEqual com []) mostram a lista inteira.
        ...(Array.isArray(cause?.actual) ? cause.actual.map((falha) => `  ${String(falha)}`) : []),
        `[${options.artifacts}] texto visível (até 2 KB):`,
        visible.length > 2048 ? `${visible.slice(0, 2048)}…` : visible,
        `[${options.artifacts}] pedidos ao BFF falso sem resposta de rota (${unanswered.length}):`,
        ...(unanswered.length ? unanswered : ['  nenhum']),
        ...(errors.length
          ? [
              `[${options.artifacts}] erros da página:`,
              ...errors.slice(0, 5).map((e) => `  ${String(e?.message ?? e).split('\n')[0]}`),
            ]
          : []),
      ].join('\n'),
    )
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
    assert.equal(basename(temp).startsWith('sz-kids-component-'), true)
    rmSync(temp, { recursive: true, force: true })
  }
}
