import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assertConsoleBrowserFonts, loadConsoleBrowserFonts } from './console-browser-fonts.mjs'

/** Real Console component/styles/fonts; the caller owns its explicitly synthetic HTTP source. */
export async function runConsoleBrowser({ entry, artifactName, handle, verify }) {
  const packageRoot = fileURLToPath(new URL('../..', import.meta.url))
  const admin = createRequire(new URL('../../package.json', import.meta.url))
  const studio = createRequire(new URL('../../../studio/package.json', import.meta.url))
  const postcss = createRequire(admin.resolve('@tailwindcss/postcss'))('postcss')
  const from = resolve(packageRoot, 'src/app/globals.css')
  const fonts = await loadConsoleBrowserFonts()
  const css = (
    await postcss([admin('@tailwindcss/postcss')({ base: packageRoot })]).process(
      readFileSync(from, 'utf8'),
      { from },
    )
  ).css
  const artifacts = resolve(packageRoot, '../../.cache/fase1-familias', artifactName)
  mkdirSync(artifacts, { recursive: true })
  writeFileSync(join(artifacts, 'fontes.json'), JSON.stringify(fonts.proofs, null, 2))
  const temp = mkdtempSync(join(tmpdir(), 'sz-console-browser-'))
  const errors = []
  let server, browser, page
  try {
    execFileSync(
      'bun',
      [
        'build',
        entry,
        '--target',
        'browser',
        '--define',
        'process.env={"NODE_ENV":"production"}',
        '--outfile',
        join(temp, 'fixture.js'),
      ],
      { cwd: packageRoot, stdio: 'pipe' },
    )
    const script = readFileSync(join(temp, 'fixture.js'))
    server = createServer(async (req, res) => {
      const url = new URL(req.url, 'http://fixture.invalid')
      const send = (body, status = 200) => {
        if (res.destroyed) return
        res.writeHead(status, {
          'content-type': 'application/json',
          'cache-control': 'private, no-store',
        })
        res.end(JSON.stringify(body))
      }
      try {
        if (url.pathname.startsWith('/api/')) {
          let raw = ''
          for await (const chunk of req) raw += chunk
          await handle({
            url,
            method: req.method,
            body: raw ? JSON.parse(raw) : null,
            headers: req.headers,
            send,
          })
          return
        }
        if (url.pathname === '/fixture.js') {
          res.writeHead(200, { 'content-type': 'text/javascript' })
          res.end(script)
          return
        }
        if (url.pathname === '/style.css') {
          res.writeHead(200, { 'content-type': 'text/css' })
          res.end(fonts.css + css)
          return
        }
        if (fonts.assets.has(url.pathname)) {
          res.writeHead(200, { 'content-type': 'font/woff2' })
          res.end(fonts.assets.get(url.pathname))
          return
        }
        res.writeHead(200, { 'content-type': 'text/html' })
        res.end(
          '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js"></script></body></html>',
        )
      } catch (cause) {
        errors.push(String(cause))
        send({ error: { message: 'Falha na fonte simulada' } }, 500)
      }
    })
    await new Promise((done) => server.listen(0, '127.0.0.1', done))
    browser = await studio('playwright-core').chromium.launch({
      headless: true,
      ...(process.env.SZ_CHECK_CHROMIUM ? { executablePath: process.env.SZ_CHECK_CHROMIUM } : {}),
    })
    page = await browser.newPage({ viewport: { width: 1280, height: 1000 } })
    page.setDefaultTimeout(15000)
    page.on('pageerror', (cause) => errors.push(cause.message))
    const origin = `http://127.0.0.1:${server.address().port}`
    await page.goto(origin)
    await assertConsoleBrowserFonts(page)
    await verify({ page, origin, artifacts })
    assert.deepEqual(errors, [], 'Erros da prova ou da página')
  } catch (cause) {
    if (page) {
      await page.screenshot({ path: join(artifacts, 'falha.png'), fullPage: true })
      writeFileSync(join(artifacts, 'falha.html'), await page.content())
    }
    throw cause
  } finally {
    await browser?.close()
    if (server) await new Promise((done) => server.close(done))
    rmSync(temp, { recursive: true, force: true })
  }
}
