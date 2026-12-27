// Abre a apresentação de cada jogo das bibliotecas e deixa a demonstração tocar até o fim: a
// mãozinha precisa achar cada peça, cada toque precisa mudar a tela, o "Vamos!" precisa caber sem
// rolar e nada pode passar da largura.
//   bun tests/visual/serve-activity-interactive-preview.ts   (noutro terminal, porta 4328)
//   node tests/visual/varrer-aberturas.mjs [--so=basico[:9]] [--fotos=pasta] [--largura=1280x800]
import { mkdirSync } from 'node:fs'
import { chromium } from '@playwright/test'

const opcao = (nome) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=')[1]
const NIVEIS = {
  basico: ['', 13],
  intermediario: ['&nivel=intermediario', 13],
  avancado: ['&nivel=avancado', 13],
  'financas-basico': ['&nivel=financas-basico', 9],
  'financas-intermediario': ['&nivel=financas-intermediario', 17],
  'financas-avancado': ['&nivel=financas-avancado', 17],
  explorador: ['&perfil=explorador', 32],
  'explorador-intermediario': ['&perfil=explorador&nivel=intermediario', 32],
  'explorador-avancado': ['&perfil=explorador&nivel=avancado', 32],
  construtor: ['&perfil=construtor', 39, 26],
  'construtor-intermediario': ['&perfil=construtor&nivel=intermediario', 39, 26],
  'construtor-avancado': ['&perfil=construtor&nivel=avancado', 39, 26],
}
const [soNivel, soJogo] = (opcao('so') ?? '').split(':')
const [width, height] = (opcao('largura') ?? '1280x800').split('x').map(Number)
const fotos = opcao('fotos')
if (fotos) mkdirSync(fotos, { recursive: true })
const fila = Object.entries(NIVEIS)
  .filter(([nivel]) => !soNivel || nivel === soNivel)
  .flatMap(([nivel, [query, ultimo, primeiro = 1]]) =>
    Array.from({ length: ultimo - primeiro + 1 }, (_, i) => ({ nivel, query, jogo: primeiro + i })),
  )
  .filter(({ jogo }) => !soJogo || soJogo.split(',').includes(String(jogo)))
let ruins = 0

async function conferir(page, { nivel, query, jogo }) {
  await page.goto(`http://127.0.0.1:4328/?tela=abertura&jogo=${jogo}${query}`)
  await page.getByRole('button', { name: /Vamos!/ }).waitFor({ timeout: 15000 })
  const achados = []
  const tela = page.locator('[data-demonstracao]')
  if (await tela.count()) {
    let antes = null
    for (;;) {
      const passo = await tela.getAttribute('data-demonstracao')
      if (passo === 'fim') break
      // Um instante antes do toque a mão já chegou; depois dele a tela precisa ter mudado.
      await page.waitForTimeout(900)
      const aponta = await tela.evaluate((e, p) => e.dataset.aponta === p, passo)
      antes = await tela.evaluate((e) => e.querySelector('[inert]').innerHTML)
      if (!(await tela.locator('.fg-mao').count())) await page.waitForTimeout(500)
      if (!(await tela.locator('.fg-mao').count()))
        achados.push(`passo ${passo}: a mão não achou a peça`)
      if (fotos) await page.screenshot({ path: `${fotos}/${nivel}-${jogo}-p${passo}.png` })
      await page
        .waitForFunction(
          (p) => document.querySelector('[data-demonstracao]').dataset.demonstracao !== p,
          passo,
          { timeout: 8000, polling: 100 },
        )
        .catch(() => achados.push(`passo ${passo}: travou`))
      const depois = await tela.evaluate((e) =>
        e.querySelector('[inert]').innerHTML.replace(/translate: [^;"]*;?/g, ''),
      )
      if (!aponta && depois === antes.replace(/translate: [^;"]*;?/g, ''))
        achados.push(`passo ${passo}: o toque não mudou nada`)
      if (achados.some((a) => a.includes('travou'))) break
    }
  } else if (!(await page.locator('.fp-demo').count())) achados.push('sem demonstração')
  await page.waitForTimeout(200)
  const medida = await page.evaluate(() => {
    const vamos = [...document.querySelectorAll('button')].find((b) => /Vamos!/.test(b.textContent))
    return {
      baixo: Math.round(vamos.getBoundingClientRect().bottom),
      largo: document.documentElement.scrollWidth - innerWidth,
    }
  })
  if (medida.baixo > height) achados.push(`o Vamos! passa ${medida.baixo - height}px da tela`)
  if (medida.largo > 0) achados.push(`${medida.largo}px a mais na largura`)
  if (fotos) await page.screenshot({ path: `${fotos}/${nivel}-${jogo}-fim.png` })
  if (achados.length) {
    ruins++
    console.log(`! ${nivel} ${jogo}: ${achados.join(' | ')}`)
  }
}

async function trabalhar() {
  let browser
  for (let n = 0; fila.length; n++) {
    if (n % 6 === 0) {
      await browser?.close()
      browser = await chromium.launch({ channel: 'chrome' })
    }
    const item = fila.shift()
    if (!item) break
    const page = await browser.newPage({ viewport: { width, height } })
    await conferir(page, item).catch((erro) => {
      ruins++
      console.log(`! ${item.nivel} ${item.jogo}: ${String(erro).slice(0, 160)}`)
    })
    await page.close().catch(() => {})
  }
  await browser?.close()
}
const total = fila.length
await Promise.all(Array.from({ length: 5 }, trabalhar))
console.log(`${total} aberturas, ${ruins} com achado`)
