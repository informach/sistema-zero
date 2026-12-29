import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'

/** Standalone fixtures must supply the same families and variables as the actual RootLayout. */
export async function loadConsoleBrowserFonts() {
  const require = createRequire(new URL('../../package.json', import.meta.url))
  const layout = readFileSync(new URL('../../src/app/layout.tsx', import.meta.url), 'utf8')
  for (const expected of [
    'Atkinson_Hyperlegible_Next',
    'Bricolage_Grotesque',
    '--font-atkinson',
    '--font-bricolage',
    'GeistMono.variable',
  ])
    assert(
      layout.includes(expected),
      `A tipografia do Console mudou: revisar a prova (${expected}).`,
    )
  const source =
    'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@200..800&family=Bricolage+Grotesque:wght@200..800&display=swap'
  const response = await fetch(source, {
    signal: AbortSignal.timeout(20_000),
    headers: { 'user-agent': 'Mozilla/5.0 Chrome/130.0.0.0 Safari/537.36' },
  })
  assert(response.ok, 'Fontes do Console indisponíveis: não qualificar com substitutas.')
  let css = await response.text()
  const assets = new Map(),
    proofs = []
  function add(source, bytes) {
    assert(bytes.length > 1000 && bytes.length < 2_000_000, 'Fonte fora dos limites esperados.')
    const sha256 = createHash('sha256').update(bytes).digest('hex'),
      path = `/console-fonts/${sha256}.woff2`
    assets.set(path, bytes)
    proofs.push({ source, path, sha256, bytes: bytes.length })
    return path
  }
  for (const url of new Set(
    [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((match) => match[1]),
  )) {
    const asset = await fetch(url, { signal: AbortSignal.timeout(20_000) })
    assert(asset.ok, 'Falha ao obter fonte real do Console.')
    css = css.replaceAll(url, add(url, Buffer.from(await asset.arrayBuffer())))
  }
  assert(
    assets.size > 0 &&
      css.includes('Atkinson Hyperlegible Next') &&
      css.includes('Bricolage Grotesque'),
    'Famílias do Console não carregadas.',
  )
  const mono = resolve(
    dirname(require.resolve('geist/font/mono')),
    'fonts/geist-mono/GeistMono-Variable.woff2',
  )
  const monoPath = add('geist/dist/fonts/geist-mono/GeistMono-Variable.woff2', readFileSync(mono))
  css += `@font-face{font-family:"Geist Mono";src:url("${monoPath}") format("woff2");font-weight:100 900;font-style:normal;font-display:swap}`
  css +=
    ':root{--font-atkinson:"Atkinson Hyperlegible Next";--font-bricolage:"Bricolage Grotesque";--font-geist-mono:"Geist Mono"}'
  return { css, assets, proofs }
}

export async function assertConsoleBrowserFonts(page) {
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    const results = await Promise.all([
      document.fonts.load('400 16px "Atkinson Hyperlegible Next"', 'Verificação de idade'),
      document.fonts.load('600 24px "Bricolage Grotesque"', 'Verificação de idade'),
      document.fonts.load('400 16px "Geist Mono"', '2026.12'),
    ])
    const style = getComputedStyle(document.documentElement)
    return {
      loaded: results.every(
        (faces) => faces.length > 0 && faces.every((face) => face.status === 'loaded'),
      ),
      body: getComputedStyle(document.body).fontFamily,
      variables: ['--font-atkinson', '--font-bricolage', '--font-geist-mono'].map((name) =>
        style.getPropertyValue(name),
      ),
    }
  })
  assert(loaded.loaded, 'As capturas exigem as três fontes reais do Console carregadas.')
  assert(loaded.body.includes('Atkinson Hyperlegible Next'), 'Texto não usa a fonte do Console.')
  assert.deepEqual(
    loaded.variables.map((value) => value.trim()),
    ['"Atkinson Hyperlegible Next"', '"Bricolage Grotesque"', '"Geist Mono"'],
  )
}
