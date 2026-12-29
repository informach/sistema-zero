// Percorre todos os jogos das bibliotecas na prévia local (`serve-activity-interactive-preview.ts`)
// e diz o que passa da caixa do jogo, por largura de tela, e os erros da página. Só leitura.
//   node tests/visual/varrer-atividades.mjs [--fotos=<pasta>] [--so=<nivel>:<jogo>]

import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const opcao = (nome) =>
  process.argv.find((a) => a.startsWith(`--${nome}=`))?.slice(nome.length + 3) ?? ''
const base = process.env.ACTIVITY_PREVIEW_URL ?? 'http://127.0.0.1:4328'
const fotos = opcao('fotos')
const so = opcao('so')
if (fotos) mkdirSync(fotos, { recursive: true })
const NIVEIS = {
  basico: ['', 13],
  intermediario: ['nivel=intermediario', 13],
  avancado: ['nivel=avancado', 13],
  'financas-basico': ['nivel=financas-basico', 9],
  'financas-intermediario': ['nivel=financas-intermediario', 17],
  'financas-avancado': ['nivel=financas-avancado', 17],
  explorador: ['perfil=explorador', 32],
  'explorador-intermediario': ['perfil=explorador&nivel=intermediario', 32],
  'explorador-avancado': ['perfil=explorador&nivel=avancado', 32],
  construtor: ['perfil=construtor', 39, 26],
  'construtor-intermediario': ['perfil=construtor&nivel=intermediario', 39, 26],
  'construtor-avancado': ['perfil=construtor&nivel=avancado', 39, 26],
}
const TELAS = [
  [1366, 768],
  [1024, 768],
  [390, 844],
]
const fila = []
for (const [nivel, [query, ultimo, primeiro = 1]] of Object.entries(NIVEIS))
  for (let jogo = primeiro; jogo <= ultimo; jogo++)
    for (let rodada = 1; rodada <= 3; rodada++)
      if (!so || so === nivel || so === `${nivel}:${jogo}`)
        fila.push({ nivel, query, jogo, rodada })

const browser = await chromium.launch({ channel: 'chrome' })
const achados = []
let vistos = 0
async function trabalhar() {
  let page
  let erros = []
  let abertas = 0
  for (let t = fila.shift(); t; t = fila.shift()) {
    // Uma página nova de tempos em tempos: a mesma, aberta centenas de vezes, cai por memória.
    if (abertas++ % 12 === 0) {
      await page?.close()
      page = await browser.newPage()
      page.on('pageerror', (e) => erros.push(e.message.slice(0, 160)))
    }
    erros = []
    await page.setViewportSize({ width: TELAS[0][0], height: TELAS[0][1] })
    await page.goto(`${base}/?${t.query}&jogo=${t.jogo}&rodada=${t.rodada}`)
    const palco = await page
      .waitForSelector('[data-fg-palco], .fp-stage, .dec-stage, [role=alert]', { timeout: 6000 })
      .catch(() => null)
    if (!palco) continue
    for (const [w, h] of TELAS) {
      await page.setViewportSize({ width: w, height: h })
      await page.waitForTimeout(200)
      const passa = await page.evaluate(() => {
        const dentro = document.querySelector('[data-fg-palco]')
        const caixa = dentro?.parentElement ?? document.body
        const c = caixa.getBoundingClientRect()
        const fora = []
        for (const el of (dentro ?? document.body).querySelectorAll('*')) {
          const r = el.getBoundingClientRect()
          if (r.width < 6 || r.height < 6) continue
          if (el.closest('svg') && el.tagName !== 'svg') continue
          const estilo = getComputedStyle(el)
          if (estilo.visibility === 'hidden' || Number(estilo.opacity) === 0) continue
          const lado = Math.max(c.left - r.left, r.right - c.right)
          if (lado > 2)
            fora.push([
              Math.round(lado),
              el.getAttribute('aria-label') ?? el.textContent?.trim().slice(0, 30) ?? el.tagName,
            ])
        }
        fora.sort((a, b) => b[0] - a[0])
        return { fora: fora.slice(0, 2), rola: document.documentElement.scrollWidth - innerWidth }
      })
      vistos++
      if (passa.fora.length || passa.rola > 1 || erros.length)
        achados.push({ ...t, w, query: undefined, ...passa, erros })
      if (fotos && (so || passa.fora.length))
        await page.screenshot({ path: `${fotos}/${t.nivel}-${t.jogo}-r${t.rodada}-${w}.png` })
    }
  }
}
await Promise.all(Array.from({ length: 4 }, trabalhar))
await browser.close()
achados.sort((a, b) => a.nivel.localeCompare(b.nivel) || a.jogo - b.jogo || a.rodada - b.rodada)
for (const a of achados)
  console.log(
    `${a.nivel} ${a.jogo} r${a.rodada} ${a.w}px`,
    JSON.stringify(a.fora),
    a.rola > 1 ? `rola ${a.rola}` : '',
    a.erros.join(' | '),
  )
console.log(`${vistos} telas vistas, ${achados.length} com achado`)
