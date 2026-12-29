import assert from 'node:assert/strict'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const source =
  'https://fonts.googleapis.com/css2?family=Baloo+2:wght@400..800&family=Nunito:wght@200..1000&display=swap'
const cacheFile = fileURLToPath(
  new URL('../../../../.cache/kids-browser-fonts-v1.json', import.meta.url),
)
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')

/** Uma captura por checkout, compartilhada pelos processos da bateria; corrupção recusa a prova. */
export function restoreKidsBrowserFonts(snapshot) {
  assert(snapshot?.version === 1 && snapshot.source === source, 'Captura de fontes incompatível.')
  assert(
    typeof snapshot.css === 'string' && hash(snapshot.css) === snapshot.cssSha256,
    'CSS de fontes alterado.',
  )
  assert(
    Array.isArray(snapshot.files) && snapshot.files.length > 0 && snapshot.files.length <= 32,
    'Inventário de fontes inválido.',
  )
  const assets = new Map(),
    proofs = []
  for (const file of snapshot.files) {
    assert(
      typeof file.base64 === 'string' && file.base64.length < 3_000_000,
      'Fonte fora dos limites esperados.',
    )
    const bytes = Buffer.from(file.base64, 'base64'),
      proof = file.proof
    assert(bytes.toString('base64') === file.base64, 'Codificação da fonte inválida.')
    assert(
      bytes.length > 1000 && bytes.length < 2_000_000 && proof?.bytes === bytes.length,
      'Tamanho da fonte inválido.',
    )
    assert(
      proof.sha256 === hash(bytes) && proof.path === `/kids-fonts/${proof.sha256}.woff2`,
      'Fonte alterada.',
    )
    assert(
      typeof proof.source === 'string' && /^https:\/\/fonts\.gstatic\.com\//.test(proof.source),
      'Origem da fonte inválida.',
    )
    assert(
      snapshot.css.includes(proof.path) && !assets.has(proof.path),
      'Inventário de fontes inconsistente.',
    )
    assets.set(proof.path, bytes)
    proofs.push(proof)
  }
  assert(
    snapshot.css.includes('Baloo 2') &&
      snapshot.css.includes('Nunito') &&
      !/https?:\/\//.test(snapshot.css),
    'Famílias Kids não carregadas localmente.',
  )
  return { css: snapshot.css, assets, proofs }
}

/** next/font supplies these variables in the real layout. Standalone fixtures need actual fonts too. */
export async function loadKidsBrowserFonts() {
  let cached
  try {
    cached = await readFile(cacheFile, 'utf8')
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error
  }
  if (cached !== undefined) return restoreKidsBrowserFonts(JSON.parse(cached))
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
  const snapshot = {
    version: 1,
    source,
    css,
    cssSha256: hash(css),
    files: proofs.map((proof) => ({ proof, base64: assets.get(proof.path).toString('base64') })),
  }
  const restored = restoreKidsBrowserFonts(snapshot)
  await mkdir(dirname(cacheFile), { recursive: true })
  const temporary = `${cacheFile}.${randomUUID()}.tmp`
  await writeFile(temporary, JSON.stringify(snapshot), { flag: 'wx' })
  await rename(temporary, cacheFile)
  return restored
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
