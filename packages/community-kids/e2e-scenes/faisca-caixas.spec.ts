import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Caixas do Faísca em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('guarda a ficha, prevê o que a caixa mostra e espera o cadeado', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=educacao-financeira/4')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')
      const debinha = page.locator('[data-fg-drop="fonte"]')
      const caixa = page.locator('[data-fg-drop="destino"]')
      const dentro = caixa.locator('.ef-vaga .ef-ficha')

      await expect(dentro).toHaveCount(2)
      await botao('Mover ficha 1').dragTo(caixa)
      await expect(dentro).toHaveCount(3)
      await botao('Devolver ficha 1').dragTo(debinha)
      await expect(dentro).toHaveCount(2)
      await botao('Mover ficha 1').tap()
      const alvo = await botao('Devolver ficha 1').boundingBox()
      expect(Math.min(alvo?.width ?? 0, alvo?.height ?? 0)).toBeGreaterThanOrEqual(44)
      await botao('Guardar').tap()

      // Com a tampa fechada, nem o desenho nem o leitor de tela contam a resposta.
      await expect(caixa.locator('.ef-tampa')).toHaveCount(1)
      await expect(dentro).toHaveCount(0)
      await expect(caixa).toHaveAttribute('aria-label', 'Na caixa, com a tampa fechada')
      await botao('2').tap()
      await expect(botao('2')).toHaveAttribute('data-erro', 'true')
      await botao('3').tap()
      await expect(resultado).toHaveText('Momento passed')
      await expect(dentro).toHaveCount(3)

      await botao('Agora outro caso').tap()
      await botao('Em três dias').tap()
      await expect(botao('Em três dias')).toHaveAttribute('data-erro', 'true')
      await expect(botao('Em três dias').locator('.ef-dia')).toHaveCount(3)
      await botao('Abre hoje').tap()
      await expect(botao('Ficou vazia').locator('.ef-ficha')).toHaveCount(0)
      await expect(botao('Cadeado abriu').locator('.ef-dia[data-passou="true"]')).toHaveCount(3)
      await botao('Ficou vazia').tap()
      await expect(botao('Ficou vazia')).toHaveAttribute('data-erro', 'true')
      await botao('Cadeado abriu').tap()
      await expect(resultado).toHaveText('Aula concluída')
      await expect(botao('Cadeado abriu').locator('.ef-ficha')).toHaveCount(1)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0)
    })
  })
}
