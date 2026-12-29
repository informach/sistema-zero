/**
 * Joga, no player da aula, o jogo pronto da primeira parte de cada curso do Explorador, com os toques que a
 * Helena manda. As fotos ficam em `.cache/estudio-aulas/jogos-prontos/<curso>-<n>.png`.
 *
 *   PORT=5209 bun packages/community-kids/e2e-scenes/fixtures/aula-cena-viva/serve.ts
 *   node scripts/cursos/estudio/conferir-jogos-prontos.mjs [curso…]
 */
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'

const { chromium } = createRequire(resolve('packages/studio/package.json'))('@playwright/test')
const base = process.env.PLAYER ?? 'http://127.0.0.1:5209'
const pasta = '.cache/estudio-aulas/jogos-prontos'
/** Depois da bandeira: esperar (s) ou tocar numa casa [coluna, linha]. */
const TOQUES = {
  'o-robo-explorador': [1, 1, 1, 1],
  'cade-o-passaro': [0.3, 1.5, [1, 2], [4, 2]],
  'o-peixe-vai-e-volta': [1, 1, 1, 1],
  'guarda-estrelas': [
    [3, 1],
    [3, 1],
    [5, 1],
    [3, 1],
    [3, 1],
  ],
  'decola-foguete': [[4, 3], [1, 1], [4, 3], 1],
  'o-resgate-do-sapo': [[1, 2], 1, 1, 1],
  'o-foguete-na-mesa-3d': [0.8, 1, 1, 1.5],
  'meu-jogo-de-explorador': [
    [0, 2],
    [1, 2],
    [2, 2],
    [3, 2],
    [4, 2],
  ],
}
mkdirSync(pasta, { recursive: true })
const pedidos = process.argv.slice(2)
const navegador = await chromium.launch()
let falhas = 0
const fila = pedidos.length ? pedidos : Object.keys(TOQUES)
/** Três páginas por vez: com as oito juntas, o player demora a abrir. */
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let curso = fila.shift(); curso; curso = fila.shift()) await jogar(curso)
  }),
)
await navegador.close()
process.exit(falhas ? 1 : 0)

async function jogar(curso) {
  const p = await navegador.newPage({ viewport: { width: 1280, height: 800 }, hasTouch: true })
  p.setDefaultTimeout(8000)
  const erros = []
  p.on('pageerror', (e) => erros.push(e.message))
  try {
    await p.goto(`${base}/?curso=${curso}&aula=1&parte=conheca-o-jogo`, { timeout: 40_000 })
    const quadro = p.locator('iframe').first()
    await quadro.waitFor({ timeout: 60_000 })
    const jogo = await (await quadro.elementHandle()).contentFrame()
    const palco = jogo.locator('canvas').first()
    await palco.waitFor()
    await p.waitForTimeout(1500)
    const foto = (n) => p.screenshot({ path: `${pasta}/${curso}-${n}.png` })
    await foto(0)
    // A bandeira pulsa enquanto espera o toque: sem o force, o Playwright esperaria ela parar.
    await jogo.locator('button').first().tap({ force: true })
    for (const [i, passo] of TOQUES[curso].entries()) {
      if (Array.isArray(passo)) {
        const { x, y, width, height } = await palco.boundingBox()
        await p.touchscreen.tap(
          x + (width * (passo[0] + 0.5)) / 6,
          y + (height * (passo[1] + 0.5)) / 4,
        )
        await p.waitForTimeout(1300)
      } else await p.waitForTimeout(passo * 1000)
      await foto(i + 1)
    }
  } catch (e) {
    erros.push(e.message.split('\n')[0])
  }
  if (erros.length) falhas++
  console.log(erros.length ? `ERRO   ${curso} ${erros.join(' | ')}` : `jogado ${curso}`)
  await p.close()
}
