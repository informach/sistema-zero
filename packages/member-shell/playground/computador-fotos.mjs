/**
 * Fotos da página solta do computador (rode `bun playground/computador.mjs` antes):
 * `node playground/computador-fotos.mjs <pasta> <largura>x<altura> "m=..&a=..&r=1&n=2" ...`
 * Depois do pedido pode vir `#Arquivos>Dados`: toca em cada um, na ordem, antes da foto.
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { abrir, emLotes, tocar } from './computador-navegador.mjs'

const [pasta, medida, ...pedidos] = process.argv.slice(2)
const [width, height] = medida.split('x').map(Number)
mkdirSync(pasta, { recursive: true })
const { chrome, base, fechar } = await abrir()
const contexto = await chrome.newContext({ viewport: { width, height }, locale: 'pt-BR' })
await emLotes(pedidos, 5, async (pedido, i) => {
  const [busca, toques = ''] = pedido.split('#')
  const p = await contexto.newPage()
  const erros = []
  p.on('pageerror', (e) => erros.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' && !/404/.test(m.text())) erros.push(m.text())
  })
  await p.goto(`${base}?${busca}`)
  await p.waitForSelector('.kz-computador', { timeout: 6000 }).catch(() => erros.push('não abriu'))
  await p.evaluate(() => document.fonts.ready)
  for (const t of toques.split('>').filter(Boolean))
    await tocar(p, t).catch((e) => erros.push(`${t}: ${e.message.split('\n')[0]}`))
  await p.waitForTimeout(150)
  await p.screenshot({ path: join(pasta, `${String(i + 1).padStart(2, '0')}.png`), fullPage: true })
  console.log(i + 1, pedido, erros.slice(0, 3).join(' | '))
  await p.close()
})
await fechar()
