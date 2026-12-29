import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Pistas em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('permite ouvir as pistas e confere cada condição antes de avançar', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=matematica-olimpica/10')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')
      await expect(
        page.getByText('Toque na peça que tem três lados.', { exact: true }),
      ).toBeVisible()
      const lados = botao('A pista diz: tem três lados.')
      await lados.tap()
      await botao('quadrado').tap()
      await expect(botao('quadrado').locator('span.fg-pop')).toHaveCount(4)
      await botao('triângulo').tap()
      await expect(resultado).toHaveText('Momento passed')
      await botao('Agora outro caso').tap()
      await expect(
        page.getByText('Toque na peça que está dentro da caixa e tem três lados.', { exact: true }),
      ).toBeVisible()
      const dentro = botao('A pista diz: está dentro da caixa.')
      await dentro.tap()
      await botao('triângulo, fora da caixa').tap()
      await expect(dentro).toHaveClass(/fg-wrong/)
      await expect(lados).not.toHaveClass(/fg-wrong/)
      await botao('quadrado, dentro da caixa').tap()
      await expect(lados).toHaveClass(/fg-wrong/)
      await expect(dentro).not.toHaveClass(/fg-wrong/)
      await botao('triângulo, dentro da caixa').tap()
      await expect(resultado).toHaveText('Aula concluída')
    })
  })
}
