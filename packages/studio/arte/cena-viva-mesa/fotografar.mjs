// Fotografa as cenas montadas por `conferir-na-mesa.ts` (chamado por ele): node fotografar.mjs <pasta>
import { readFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const pasta = process.argv[2]
const cenas = JSON.parse(readFileSync(`${pasta}/cenas.json`, 'utf8'))
const navegador = await chromium.launch()
const recados = []
await Promise.all(
  cenas.map(async ({ nome, html, fotos }) => {
    const p = await navegador.newPage({ viewport: { width: 900, height: 560 } })
    p.on('console', (m) => {
      if (/warn|error/.test(m.type()) && !/GPU stall|demorando para desenhar/.test(m.text()))
        recados.push(`${nome}: ${m.text().slice(0, 300)}`)
    })
    p.on('pageerror', (e) => recados.push(`${nome}: ${e.message.slice(0, 300)}`))
    await p.setContent(readFileSync(html, 'utf8'), { waitUntil: 'commit' })
    await p.waitForFunction(
      () => window.SZCenaViva?.__palco === '3d' && window.__szModelosPendentes === 0,
      null,
      {
        timeout: 40_000,
      },
    )
    const inicio = Date.now()
    for (const t of fotos) {
      await p.waitForTimeout(Math.max(0, t - (Date.now() - inicio)))
      await p.screenshot({ path: `${pasta}/${nome}-${t}.png` })
    }
  }),
)
await navegador.close()
console.log(recados.length ? recados.join('\n') : `fotos em ${pasta}`)
