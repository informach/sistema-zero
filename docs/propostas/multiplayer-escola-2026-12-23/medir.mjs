// Mede a altura real de cada prancha (Chromium, escala 1:1) e grava ./alturas.json.
// Uso: node medir.mjs [pasta-de-fotos]  (com Node; o Playwright vem do funnel do repositório).
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const raiz = join(aqui, '..', '..', '..')
const { chromium } = await import(
  pathToFileURL(join(raiz, 'packages/funnel/node_modules/playwright/index.mjs')).href
)
const fotos = process.argv[2]
if (fotos) mkdirSync(fotos, { recursive: true })

const pasta = join(aqui, 'project')
const navegador = await chromium.launch()
const alturas = {}
for (const arquivo of readdirSync(pasta).filter((a) => a.endsWith('.dc.html'))) {
  const fonte = readFileSync(join(pasta, arquivo), 'utf8')
  const largura = Number(/"width":(\d+)/.exec(fonte)[1])
  const helmet = /<helmet>([\s\S]*?)<\/helmet>/.exec(fonte)[1]
  const corpo = /<\/helmet>([\s\S]*?)<\/x-dc>/.exec(fonte)[1]
  const pagina = await navegador.newPage({ viewport: { width: largura, height: 400 } })
  await pagina.setContent(
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">${helmet}</head><body>${corpo}</body></html>`,
    { waitUntil: 'networkidle' },
  )
  const altura = await pagina.evaluate(() =>
    Math.ceil(document.body.firstElementChild.getBoundingClientRect().height),
  )
  alturas[arquivo] = altura
  if (fotos) {
    await pagina.setViewportSize({ width: largura, height: altura })
    await pagina.screenshot({ path: join(fotos, arquivo.replace('.dc.html', '.png')) })
  }
  await pagina.close()
}
await navegador.close()
writeFileSync(join(aqui, 'alturas.json'), `${JSON.stringify(alturas, null, 1)}\n`)
console.log(alturas)
