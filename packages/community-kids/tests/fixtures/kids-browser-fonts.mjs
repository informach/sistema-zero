import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

/** next/font supplies these variables in the real layout. Standalone fixtures need actual fonts too. */
export async function loadKidsBrowserFonts() {
  const source =
    'https://fonts.googleapis.com/css2?family=Baloo+2:wght@400..800&family=Nunito:wght@200..1000&display=swap'
  const response = await fetch(source, {
    signal: AbortSignal.timeout(20_000),
    headers: { 'user-agent': 'Mozilla/5.0 Chrome/130.0.0.0 Safari/537.36' },
  })
  assert(response.ok, 'Fontes Kids indisponíveis: não qualificar com fallback.')
  let css = await response.text()
  const assets = new Map(),
    proofs = []
  for (const url of new Set(
    [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((match) => match[1]),
  )) {
    const asset = await fetch(url, { signal: AbortSignal.timeout(20_000) })
    assert(asset.ok, 'Falha ao obter fonte Kids real.')
    const bytes = Buffer.from(await asset.arrayBuffer())
    assert(bytes.length > 1000 && bytes.length < 2_000_000, 'Fonte fora dos limites esperados.')
    const digest = createHash('sha256').update(bytes).digest('hex'),
      path = `/kids-fonts/${digest}.woff2`
    assets.set(path, bytes)
    proofs.push({ source: url, path, sha256: digest, bytes: bytes.length })
    css = css.replaceAll(url, path)
  }
  assert(
    assets.size > 0 && css.includes('Baloo 2') && css.includes('Nunito'),
    'Famílias Kids não carregadas.',
  )
  css += ':root{--font-baloo:"Baloo 2";--font-nunito:"Nunito"}'
  return { css, assets, proofs }
}

export async function assertKidsBrowserFonts(page) {
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    const body = await document.fonts.load('400 16px "Nunito"', 'Criação'),
      display = await document.fonts.load('800 24px "Baloo 2"', 'Criação')
    return {
      bodyLoaded: body.length > 0 && body.every((face) => face.status === 'loaded'),
      displayLoaded: display.length > 0 && display.every((face) => face.status === 'loaded'),
      computedBody: getComputedStyle(document.body).fontFamily,
      bodyVariable: getComputedStyle(document.documentElement).getPropertyValue('--font-nunito'),
      displayVariable: getComputedStyle(document.documentElement).getPropertyValue('--font-baloo'),
    }
  })
  assert(
    loaded.bodyLoaded && loaded.displayLoaded,
    'As capturas exigem as duas fontes Kids carregadas.',
  )
  assert(
    loaded.computedBody.includes('Nunito') &&
      loaded.bodyVariable.includes('Nunito') &&
      loaded.displayVariable.includes('Baloo 2'),
    'Tipografia não corresponde ao layout Kids.',
  )
}
