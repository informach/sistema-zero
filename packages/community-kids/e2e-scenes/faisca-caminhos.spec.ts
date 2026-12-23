import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`O cartão do Faísca em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('compara as fileiras e separa o cartão do lugar do encontro', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=educacao-financeira/6')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')

      const errar = async (nome: string) => {
        await botao(nome).tap()
        await expect(botao(nome)).toHaveAttribute('data-erro', 'true')
      }
      const cena = page.locator('[data-cena="valor"]')
      for (const n of [5, 6, 4]) {
        const fichas = cena.locator(`[data-n="${n}"] img`)
        await expect(fichas).toHaveCount(n)
        await expect
          .poll(() =>
            fichas.evaluateAll((items) =>
              items.every((i) => (i as HTMLImageElement).naturalWidth > 0),
            ),
          )
          .toBe(true)
        const linha = await fichas.evaluateAll((items) =>
          items.map((i) => i.getBoundingClientRect().top),
        )
        expect(new Set(linha).size).toBe(1)
      }
      await errar('6')
      await botao('4').tap()
      await errar('4')
      await botao('6').tap()
      await expect(resultado).toHaveText('Momento passed')
      await botao('Agora outro caso').tap()
      await expect(botao('Cartão').getByRole('img', { name: 'Cartão com estrela' })).toBeVisible()
      await errar('Feira')
      await botao('Cartão').tap()
      await expect(botao('Feira').getByRole('img', { name: 'Feira dos cartões' })).toBeVisible()
      await errar('Cartão')
      await botao('Feira').tap()
      await expect(resultado).toHaveText('Aula concluída')
    })
  })
}
