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
    [480, 280],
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
