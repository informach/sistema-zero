import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import { palcoExploradorCss } from '../src/official-extensions/cena-viva/palcoExplorador'

test('o palco do Explorador mantém os três controles inteiros ao mudar de tamanho', async ({
  page,
}) => {
  // A prévia da aula roda em um documento próprio e recebe a altura disponível no editor.
  await page.setContent(`<style>${palcoExploradorCss}</style>
    <main class="sz-palco">
      <header class="sz-palco__barra">
        <div class="sz-palco__botoes">
          <button class="sz-palco__b sz-palco__b--rodar">Rodar</button>
          <button class="sz-palco__b sz-palco__b--parar">Parar</button>
          <button class="sz-palco__b sz-palco__b--comeco">Começo</button>
        </div>
        <div class="sz-palco__estrelas"><div><svg></svg><svg></svg><svg></svg></div>0</div>
      </header>
      <div class="sz-palco__area"><div class="sz-palco__cena"></div></div>
    </main>`)
  for (const [width, height] of [
    [244, 280],
    [280, 280],
    [296, 320],
    [320, 400],
    [356, 320],
    [390, 370],
    [421, 300],
    [479, 300],
    [480, 280],
    [561, 330],
    [641, 360],
    [520, 306],
    [590, 315],
    [640, 335],
    [780, 260],
    [820, 240],
    [1024, 606],
  ] as const) {
    await page.setViewportSize({ width, height })
    const bounds = await page
      .locator('button,.sz-palco__estrelas')
      .evaluateAll((items) => items.map((el) => el.getBoundingClientRect().toJSON()))
    expect(bounds).toHaveLength(4)
    for (const [i, item] of bounds.entries()) {
      expect(item.left).toBeGreaterThanOrEqual(0)
      expect(item.right).toBeLessThanOrEqual(width)
      expect(item.bottom).toBeLessThanOrEqual(height)
      if (i < 3) expect(Math.min(item.width, item.height)).toBeGreaterThanOrEqual(44)
      for (const other of bounds.slice(i + 1)) {
        expect(
          item.right <= other.left ||
            item.bottom <= other.top ||
            other.right <= item.left ||
            other.bottom <= item.top,
        ).toBe(true)
      }
    }
    if (width === 520) expect(bounds[0]?.top).toBe(bounds[2]?.top)
    if (width === 820) expect(bounds[0]?.left).toBe(bounds[2]?.left)
  }
})

test('na aula curta do celular, a prévia não encolhe para caberem os cartões', async ({ page }) => {
  const css = readFileSync(new URL('../src/styles/kids.css', import.meta.url), 'utf8')
  await page.setViewportSize({ width: 320, height: 640 })
  // Espaço após descontar a barra de envio, as abas e os objetivos do projeto.
  await page.setContent(`<style>
  @layer components {
    .sz-cena-palco {flex:0 1 auto}
    .sz-cena-arrumacao-slot{flex:1 1 0; overflow:auto}
  }
  ${css}
  body {margin:0}
  .sz-jogo {display:flex;flex-direction:column;height:302px}
  </style>
  <main class="sz-jogo" data-palco="explorador">
    <header class="sz-jogo__linha" style="height:54px"></header>
    <section class="sz-jogo__lembrete" data-mudancas="0" style="height:52px"></section>
    <div class="sz-cena-palco"></div>
    <section class="sz-cena-arrumacao-slot" style="min-height:140px"><div style="height:260px"></div></section>
  </main>`)
  const palco = page.locator('.sz-cena-palco')
  const rect = await palco.evaluate((el) => el.getBoundingClientRect().toJSON())
  expect(rect.height).toBeGreaterThanOrEqual(200)
  expect(rect.bottom).toBeLessThanOrEqual(302)
  const cartoes = page.locator('.sz-cena-arrumacao-slot > div')
  await cartoes.scrollIntoViewIfNeeded()
  expect(await cartoes.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(302)
  await page.locator('.sz-jogo__lembrete').evaluate((el) => el.setAttribute('data-mudancas', '1'))
  expect(await palco.evaluate((el) => el.clientHeight)).toBeGreaterThanOrEqual(200)
})
