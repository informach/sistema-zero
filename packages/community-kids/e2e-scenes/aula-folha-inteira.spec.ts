import { expect, type Page, test } from '@playwright/test'

/**
 * Na aula a ferramenta de desenho divide a tela com o vídeo. A folha tem que aparecer inteira ao
 * abrir, com qualquer instrumento, e nenhum botão pode sair da tela nem cobrir outro.
 */
const FAIXAS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
]
const TELAS = [
  [1280, 720],
  [1366, 768],
  [1440, 900],
  [768, 1024],
] as const

async function conferir(page: Page) {
  return page.evaluate(() => {
    const tela = document.querySelector('.kz-ferramenta')
    const mesa = document.querySelector('.kz-ferramenta__mesa')?.getBoundingClientRect()
    const folha = document
      .querySelector('.pin-stage [aria-label="Área de desenho"], .pin-stage .pin-paper')
      ?.getBoundingClientRect()
    if (!tela || !mesa || !folha) return { lado: 0, inteira: false, fora: ['sem folha'] }
    const fora: string[] = []
    for (const botao of tela.querySelectorAll('button')) {
      const caixa = botao.getBoundingClientRect()
      if (!botao.checkVisibility() || caixa.width < 2) continue
      for (let pai = botao.parentElement; pai && tela.contains(pai); pai = pai.parentElement) {
        const estilo = getComputedStyle(pai)
        if (estilo.overflowX === 'visible' || estilo.overflowX === 'auto') continue
        const limite = pai.getBoundingClientRect()
        if (caixa.right > limite.right + 1 || caixa.left < limite.left - 1)
          fora.push(botao.getAttribute('aria-label') ?? botao.textContent ?? '')
      }
    }
    return {
      lado: Math.round(Math.min(folha.width, folha.height)),
      inteira:
        folha.top >= mesa.top - 1 &&
        folha.bottom <= mesa.bottom + 1 &&
        folha.left >= mesa.left - 1 &&
        folha.right <= mesa.right + 1,
      fora,
    }
  })
}

for (const desenho of ['', 'pixel']) {
  for (const faixa of FAIXAS) {
    test(`a folha aparece inteira na aula · ${faixa}${desenho && ` em ${desenho}`}`, async ({
      page,
    }) => {
      test.setTimeout(90_000)
      await page.goto(
        `http://127.0.0.1:5208/?curso=meu-jogo-de-explorador&parte=desenhar&visto=1&faixa=${faixa}${desenho && `&desenho=${desenho}`}`,
      )
      const instrumentos = page.locator('.kz-ferramenta .kz-instrumento')
      await expect(instrumentos.first()).toBeVisible()
      for (const [width, height] of TELAS) {
        await page.setViewportSize({ width, height })
        const total = await instrumentos.count()
        for (let i = 0; i < total; i++) {
          await instrumentos.nth(i).evaluate((botao: HTMLElement) => botao.click())
          await expect
            .poll(() => conferir(page), { message: `${width}x${height}, instrumento ${i}` })
            .toEqual({ lado: expect.any(Number), inteira: true, fora: [] })
          expect((await conferir(page)).lado).toBeGreaterThanOrEqual(90)
        }
      }
    })
  }
}

for (const faixa of FAIXAS) {
  test(`a mesa do Molda aparece inteira na aula · ${faixa}`, async ({ page }) => {
    await page.goto(
      `http://127.0.0.1:5208/?curso=meu-jogo-de-explorador&parte=desenhar&visto=1&faixa=${faixa}&desenho=molda`,
    )
    await expect(page.locator('.kz-ferramenta .kz-instrumento').first()).toBeVisible()
    for (const [width, height] of TELAS) {
      await page.setViewportSize({ width, height })
      await expect
        .poll(
          () =>
            page.evaluate(() => {
              const mesa = document.querySelector('.kz-ferramenta__mesa')?.getBoundingClientRect()
              const palco = document
                .querySelector('.mld-fx-stage__canvas canvas, .mld-stage-viewport canvas')
                ?.getBoundingClientRect()
              return Boolean(
                mesa &&
                  palco &&
                  palco.width >= 180 &&
                  palco.height >= 90 &&
                  palco.top >= mesa.top - 1 &&
                  palco.bottom <= mesa.bottom + 1,
              )
            }),
          { message: `${width}x${height}` },
        )
        .toBe(true)
    }
  })
}
