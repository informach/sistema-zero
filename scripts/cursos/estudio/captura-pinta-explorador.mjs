/** Pinta no player do Explorador. Use o ensaio de aula-cena-viva com rascunhos ativos.
 * Abre o diálogo de envio e mede os controles sem enviar nada. */

import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { desenhar } from './desenho-da-tela.mjs'

const { chromium } = createRequire(resolve('packages/studio/package.json'))('@playwright/test')
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1366, height: 965 }, hasTouch: true })
const base = process.env.AULA_CENA_VIVA ?? 'http://127.0.0.1:5209'
const medidas = {},
  imagens = {}
const botao = (name) => p.getByRole('button', { name, exact: true }).last()
const espera = async () => p.waitForTimeout(420)
const medir = async (n, el = botao(n)) => {
  const r = await el.boundingBox()
  if (!r) throw Error(n)
  medidas[n] = [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10)
}
const tocar = async (n) => {
  await medir(n)
  await botao(n).tap()
  await espera()
}
const folha = async (chave) => {
  const palco = p.getByRole('img', { name: 'Área de desenho' })
  await medir(chave, palco)
  const [x, y, w, h] = medidas[chave]
  await p.touchscreen.tap(x + w / 2, y + h / 2)
  await espera()
}
const ler = async (n, seletor, fora = []) => {
  const v = await p.evaluate(desenhar, { seletor, fora })
  console.log(
    n,
    v.d.length,
    v.d
      .filter((q) => q.t === 'falta')
      .map((q) => q.o)
      .slice(0, 3),
  )
  imagens[n] = v
}
try {
  await p.goto(base + '/?curso=meu-jogo-de-explorador&parte=desenhar')
  await p.getByRole('img', { name: 'Área de desenho' }).waitFor()
  await tocar('Expandir')
  await p.addStyleTag({ content: '*{animation:none!important;transition:none!important}' })
  await botao('Reduzir').evaluate((b) =>
    b.closest('.fixed.inset-0').setAttribute('data-oficina', ''),
  )
  await ler('base', '[data-oficina]')
  await tocar('Formas')
  await medir('Quadrado')
  await medir('Coração')
  await ler('formas', '[data-oficina]')
  await tocar('Bola')
  await folha('folha-formas')
  await ler('maior', '[data-oficina]')
  for (let i = 1; i <= 5; i++) await tocar('Maior')
  await tocar('Balde')
  await ler('contorno', '[data-oficina]')
  await tocar('Amarelo')
  await folha('folha-balde')
  await ler('balde', '[data-oficina]')
  await tocar('Carinhas')
  await medir('Normal')
  const dialog = async (nome) => {
    const el = p.getByRole('dialog').last()
    await el.evaluate((el) => el.setAttribute('data-janela', ''))
    await ler(nome, '[data-janela]')
  }
  await dialog('redonda')
  await tocar('Bichinho')
  await dialog('estilos')
  await p.mouse.move(363, 339)
  await p.mouse.down()
  await p.mouse.move(363, 375, { steps: 18 })
  await p.mouse.up()
  await tocar('Feliz')
  await dialog('teste')
  await tocar('Pronto!')
  await p.waitForTimeout(1200)
  await tocar('Enviar meu desenho')
  await medir('Falar', p.getByRole('button', { name: 'Falar em vez de escrever' }))
  await medir('Enviar')
  await dialog('envio')
  writeFileSync('.cache/estudio-aulas/pinta-explorador.json', JSON.stringify({ medidas, imagens }))
  console.log(medidas)
} finally {
  await b.close()
}
