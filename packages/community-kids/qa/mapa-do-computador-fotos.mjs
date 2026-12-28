/** `node qa/mapa-do-computador-fotos.mjs <pasta> <largura>x<altura> "f=..&m=..&n=.." ...` */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { abrir, emLotes } from '../../member-shell/playground/computador-navegador.mjs'

const [pasta, medida, ...pedidos] = process.argv.slice(2)
const [width, height] = medida.split('x').map(Number)
mkdirSync(pasta, { recursive: true })
const { chrome, base, fechar } = await abrir()
const contexto = await chrome.newContext({ viewport: { width, height }, locale: 'pt-BR' })
await emLotes(pedidos, 4, async (pedido, i) => {
  const p = await contexto.newPage()
  const erros = []
  p.on('pageerror', (e) => erros.push(e.message))
  await p.goto(`${base}mapa.html?${pedido}`)
  await p.waitForSelector('svg', { timeout: 8000 }).catch(() => erros.push('não abriu'))
  await p.evaluate(() => document.fonts.ready)
  await p.waitForTimeout(300)
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  if (sobra > 0) erros.push(`passa ${sobra}px`)
  await p.screenshot({ path: join(pasta, `${String(i + 1).padStart(2, '0')}.png`), fullPage: true })
  console.log(i + 1, pedido, erros.slice(0, 3).join(' | '))
  await p.close()
})
await fechar()
