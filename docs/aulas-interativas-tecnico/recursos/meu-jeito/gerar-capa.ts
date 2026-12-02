/**
 * A arte da capa do Passo a passo de "O Jogo do Meu Jeito" (`caderno-visual/arte/capa-meu-jeito.jpg`).
 *
 * O curso não tem ilustração própria: a capa é a cena do jogo do curso, com o cenário da nebulosa
 * do projeto, e a nave e as pedras desenhadas no Pinta como as aulas pedem (`desenhos.ts`, os
 * mesmos desenhos dos prints), ampliadas. A nave em pixel art fica com os quadradinhos à mostra. Os
 * desenhos ficam na metade de cima, longe da faixa da capa (590 a 660 px da folha).
 *
 *   SZ_CHECK_CHROMIUM=<chromium> bun docs/aulas-interativas-tecnico/recursos/meu-jeito/gerar-capa.ts
 */
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { projetoJeito } from '../../qa/meu-jeito-projeto'
import { naveSvg, pedraSvg } from './desenhos'

const root = resolve(import.meta.dir, '../../../..')
const saida = resolve(import.meta.dir, '../caderno-visual/arte/capa-meu-jeito.jpg')
const assets = new Map(
  (projetoJeito('nave', { arte: false }).assets ?? []).map((a) => [a.name, a.dataUrl]),
)
const imagem = (nome: string) => {
  const url = assets.get(nome)
  if (!url) throw new Error(`Imagem ausente no projeto: ${nome}`)
  return url
}
const svgUrl = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
const W = 1600
const H = 1390
const pedra = (q: 0 | 1, x: number, y: number, lado: number, giro: number) =>
  `<img src="${svgUrl(pedraSvg(q))}" style="left:${x}px;top:${y}px;width:${lado}px;height:${lado}px;transform:rotate(${giro}deg)">`
const laser = (x: number, y: number) =>
  `<img src="${imagem('laser-ciano')}" style="left:${x}px;top:${y}px;width:40px;height:112px">`
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
html, body { margin: 0; }
.cena { position: relative; width: ${W}px; height: ${H}px; overflow: hidden; background: #140f33 url(${imagem('cenario-nebulosa')}) center / cover no-repeat; }
.cena img { position: absolute; }
.nave { image-rendering: pixelated; filter: drop-shadow(0 18px 30px #0008); }
</style></head><body><div class="cena">
${pedra(0, 170, 220, 300, -14)}
${pedra(1, 1110, 140, 260, 12)}
${pedra(0, 1000, 560, 210, 28)}
${pedra(1, 330, 640, 170, -30)}
${laser(780, 560)}
${laser(780, 380)}
<img class="nave" src="${svgUrl(naveSvg(1))}" style="left:${W / 2 - 200}px;top:740px;width:400px;height:400px">
</div></body></html>`

const { chromium } = createRequire(resolve(root, 'packages/studio/package.json'))(
  '@playwright/test',
) as typeof import('@playwright/test')
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.SZ_CHECK_CHROMIUM ?? chromium.executablePath(),
})
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } })
  await page.setContent(html)
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((i) => i.decode()))
  })
  await page.locator('.cena').screenshot({ path: saida, type: 'jpeg', quality: 92 })
  console.log(`Capa em ${saida}`)
} finally {
  await browser.close()
}
