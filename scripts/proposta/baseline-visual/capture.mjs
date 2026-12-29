import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url)),
  root = resolve(here, '../../..')
const manifest = JSON.parse(
  readFileSync(join(root, 'docs/implantacao/fase-1/baseline-revisao.json'), 'utf8'),
)
const reference = resolve(process.env.BASELINE_REFERENCE_ROOT ?? '')
assert(process.env.BASELINE_REFERENCE_ROOT, 'Checkout separado da main é obrigatório.')
assert.notEqual(reference, root)
assert.equal(
  execFileSync('git', ['rev-parse', 'HEAD'], { cwd: reference, encoding: 'utf8' }).trim(),
  manifest.sourceCommit,
)
const sha256 = (value) => createHash('sha256').update(value).digest('hex')
for (const source of manifest.visualSources)
  assert.equal(sha256(readFileSync(join(reference, source.path))), source.sourceSha256, source.path)
const artifacts = join(root, '.cache/fase1-familias/baseline-main'),
  temp = mkdtempSync(join(tmpdir(), 'sz-baseline-main-'))
mkdirSync(artifacts, { recursive: true })
const studio = createRequire(join(reference, 'packages/studio/package.json'))
const { chromium } = studio('playwright-core')
const fonts = new Map(),
  fontProofs = [],
  errors = [],
  results = [],
  copied = []
const families =
  'family=Atkinson+Hyperlegible+Next:wght@400;600;700&family=Baloo+2:wght@400;600;700;800&family=Bricolage+Grotesque:wght@400;600;700;800&family=Nunito:wght@400;600;700;800&family=Silkscreen&display=swap'
const cssSource = `https://fonts.googleapis.com/css2?${families}`
const response = await fetch(cssSource, {
  signal: AbortSignal.timeout(20000),
  headers: { 'user-agent': 'Mozilla/5.0 Chrome/130.0.0.0 Safari/537.36' },
})
assert(response.ok, 'Não foi possível obter as fontes reais.')
let fontCss = await response.text()
for (const source of new Set(
  [...fontCss.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((match) => match[1]),
)) {
  const font = await fetch(source, { signal: AbortSignal.timeout(20000) })
  assert(font.ok)
  const bytes = Buffer.from(await font.arrayBuffer())
  assert(bytes.length > 1000 && bytes.length < 2_000_000)
  const path = `/baseline-fonts/${sha256(bytes)}.woff2`
  fonts.set(path, bytes)
  fontCss = fontCss.replaceAll(source, path)
  fontProofs.push({ source, path, sha256: sha256(bytes), bytes: bytes.length })
}
assert(fonts.size > 0)
fontCss +=
  ':root{--font-baloo:"Baloo 2";--font-nunito:"Nunito";--font-atkinson:"Atkinson Hyperlegible Next";--font-bricolage:"Bricolage Grotesque";--font-silkscreen:"Silkscreen"}'
const styles = {},
  bundles = {},
  publicRoots = {}
let server, browser
try {
  for (const [kind, packageName] of [
    ['kids', 'community-kids'],
    ['community', 'community'],
  ]) {
    const packageRoot = join(reference, 'packages', packageName)
    const fixture = join(packageRoot, 'tests/fixtures/phase1-baseline-reference.tsx')
    assert(!existsSync(fixture), 'Não sobrescrever arquivo do checkout de referência.')
    mkdirSync(dirname(fixture), { recursive: true })
    writeFileSync(fixture, readFileSync(join(here, `${kind}.tsx`)))
    copied.push(fixture)
    const client = createRequire(join(packageRoot, 'package.json'))
    const postcss = createRequire(client.resolve('@tailwindcss/postcss'))('postcss')
    const from = join(packageRoot, 'src/app/globals.css')
    styles[kind] =
      fontCss +
      '\n' +
      (
        await postcss([client('@tailwindcss/postcss')({ base: packageRoot })]).process(
          readFileSync(from, 'utf8'),
          { from },
        )
      ).css
    const output = join(temp, `${kind}.js`)
    execFileSync(
      'bun',
      [
        'build',
        fixture,
        '--target',
        'browser',
        '--define',
        'process.env={"NODE_ENV":"production"}',
        '--outfile',
        output,
      ],
      { cwd: packageRoot, stdio: 'pipe' },
    )
    bundles[kind] = readFileSync(output)
    publicRoots[kind] = join(packageRoot, 'public')
  }
  const profileId = '44444444-aaaa-4444-8444-444444444444'
  server = createServer((req, res) => {
    const url = new URL(req.url, 'http://local'),
      kind = url.searchParams.get('space') === 'community' ? 'community' : 'kids'
    const send = (body, type = 'application/json', status = 200) => {
      res.writeHead(status, { 'content-type': type })
      res.end(type === 'application/json' ? JSON.stringify(body) : body)
    }
    if (url.pathname === '/style.css') return send(styles[kind], 'text/css')
    if (url.pathname === '/fixture.js') return send(bundles[kind], 'text/javascript')
    if (fonts.has(url.pathname)) return send(fonts.get(url.pathname), 'font/woff2')
    if (url.pathname.startsWith('/api/')) {
      if (req.method !== 'GET')
        return send({ error: { code: 'BASELINE_READ_ONLY' } }, 'application/json', 405)
      if (url.pathname === '/api/profiles')
        return send({
          profiles: [
            {
              id: profileId,
              name: 'Lua',
              avatarUrl: null,
              whatsapp: null,
              birthDate: null,
              publicProfileEnabled: false,
              sortOrder: 0,
            },
          ],
        })
      if (url.pathname === '/api/parents/avatares') return send({ avatars: {} })
      if (url.pathname.endsWith('/controls')) {
        if (url.searchParams.get('state') === 'loading') return
        return send({
          controls: {
            aiChat: true,
            streak: true,
            clube: true,
            ranking: true,
            dailyLimitMinutes: 60,
            limitWarning: true,
          },
        })
      }
      if (url.pathname.endsWith('/usage')) return send({ usage: null })
      if (/teacher|recados|unread/.test(url.pathname))
        return send({ unread: 0, count: 0, items: [] })
      return send({ error: { code: 'BASELINE_UNAVAILABLE' } }, 'application/json', 503)
    }
    if (/\.(svg|png|webp|jpg|woff2)$/.test(url.pathname)) {
      for (const publicRoot of Object.values(publicRoots)) {
        const file = resolve(publicRoot, `.${decodeURIComponent(url.pathname)}`)
        if (file.startsWith(publicRoot + sep) && existsSync(file))
          return send(
            readFileSync(file),
            url.pathname.endsWith('.svg') ? 'image/svg+xml' : 'application/octet-stream',
          )
      }
      return send({}, 'application/json', 404)
    }
    send(
      `<!doctype html><html lang="pt-BR" data-sz-palette="${url.searchParams.get('palette') ?? 'blue'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="sz-session" content="33333333-aaaa-4333-8333-333333333333"><link rel="stylesheet" href="/style.css?space=${kind}"></head><body class="bg-background text-foreground"><div id="root"></div><script type="module" src="/fixture.js?space=${kind}"></script></body></html>`,
      'text/html',
    )
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  browser = await chromium.launch({ headless: true })
  for (const space of ['kids', 'parents', 'community']) {
    for (const width of [1440, 1024, 768, 390, 320]) {
      const page = await browser.newPage({
        viewport: { width, height: 1000 },
        reducedMotion: 'reduce',
      })
      page.on('pageerror', (error) => errors.push({ space, width, message: error.message }))
      await page.route('**/*', (route) =>
        new URL(route.request().url()).hostname === '127.0.0.1' ? route.continue() : route.abort(),
      )
      await page.goto(
        `http://127.0.0.1:${server.address().port}/${space === 'parents' ? 'pais/familia' : space === 'community' ? 'cursos' : 'jornada'}?space=${space === 'community' ? 'community' : 'kids'}`,
      )
      await page.getByRole('heading', { level: 1 }).waitFor()
      const expected =
        space === 'community'
          ? ['Atkinson Hyperlegible Next', 'Bricolage Grotesque', 'Silkscreen']
          : ['Nunito', 'Baloo 2']
      for (const family of expected)
        assert(
          (await page.evaluate(
            async (name) => (await document.fonts.load(`600 18px "${name}"`)).length,
            family,
          )) > 0,
          family,
        )
      await page.evaluate(() => document.fonts.ready)
      const metrics = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - innerWidth,
        bodyFont: getComputedStyle(document.body).fontFamily,
        headingFont: getComputedStyle(document.querySelector('h1')).fontFamily,
        images: [...document.images].every((img) => img.complete && img.naturalWidth > 0),
        icons: document.querySelectorAll('svg').length,
      }))
      assert(metrics.overflow <= 1, `${space}/${width}: overflow ${metrics.overflow}`)
      assert(metrics.images, `${space}/${width}: imagem incompleta`)
      assert(metrics.icons > 0, `${space}/${width}: sem ícones`)
      const file = `${space}-${width}.png`
      await page.screenshot({ path: join(artifacts, file), fullPage: true })
      results.push({ space, width, screenshot: file, ...metrics })
      await page.close()
    }
  }
  assert.deepEqual(errors, [])
  writeFileSync(
    join(artifacts, 'manifest.json'),
    JSON.stringify(
      {
        sourceCommit: manifest.sourceCommit,
        mode: 'real components from frozen main; synthetic GET fixtures; no authenticated or productive writes',
        fontCssSource: cssSource,
        fonts: fontProofs,
        captures: results,
        errors,
      },
      null,
      2,
    ),
  )
  console.log(
    `Baseline da main: ${results.length} capturas; fontes e ícones reais; nenhum overflow ou erro de página.`,
  )
} finally {
  await browser?.close()
  if (server) await new Promise((done) => server.close(done))
  for (const fixture of copied) rmSync(fixture)
  rmSync(temp, { recursive: true, force: true })
}
