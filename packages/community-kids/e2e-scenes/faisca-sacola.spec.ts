import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Sacola em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('confere cada cesto, tira a estrela e separa as três caixas', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=matematica-olimpica/11')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')
      const estrela = botao('Estrela. Pode sair estrela da sacola?')
      const lua = botao('Lua. Pode sair lua da sacola?')
      await lua.tap()
      await botao('Pode sair').tap()
      await expect(
        page.getByText('Olhe a sacola: tem alguma lua? Não tem.', { exact: true }),
      ).toBeVisible()
      await lua.tap()
      await botao('Não pode sair').tap()
      await estrela.tap()
      await botao('Pode sair').tap()
      await expect(page.locator('[data-fg-saiu="estrela"]')).toBeVisible()
      await expect(resultado).toHaveText('Momento passed')
      await botao('Agora outro caso').tap()
      await botao('Caixa com redondas e quadradas. Tirar uma redonda.').tap()
      await botao('Pode acontecer').tap()
      await botao('Caixa só com redondas. Tirar uma redonda.').tap()
      await botao('Vai acontecer').tap()
      await botao('Caixa só com redondas. Tirar uma quadrada.').tap()
      await botao('Não pode acontecer').tap()
      await expect(resultado).toHaveText('Aula concluída')
    })
  })
}
