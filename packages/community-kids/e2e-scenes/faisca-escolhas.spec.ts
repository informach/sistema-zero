import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Escolhas do Faísca em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('escolhe pelo objetivo, paga o picolé e compara o que ficou', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=educacao-financeira/2')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')
      const origem = page.locator('[data-fg-drop="fonte"]')
      const loja = page.locator('[data-fg-drop="destino"]')

      for (const [missao, certo, errado] of [
        ['Desenho de uma casa sem telhado', 'Lápis', 'Bola'],
        ['Gol no quintal', 'Bola', 'Lápis'],
      ] as const) {
        await expect(page.getByAltText(missao)).toBeVisible()
        await botao(errado).tap()
        await expect(botao(errado)).toHaveAttribute('data-erro', 'true')
        await botao(certo).tap()
      }
      await expect(resultado).toHaveText('Momento passed')
      await botao('Agora outro caso').tap()
      const comparar = botao('Comparar')
      await expect(comparar).toBeDisabled()
      await expect(loja.locator('.ef-hole')).toHaveCount(2)
      await expect(origem.locator('.ef-coin')).toHaveCount(5)
      await botao('Mover ficha 5').dragTo(loja)
      await comparar.tap()
      await expect(page.getByText('Falta usar mais uma ficha.').first()).toBeVisible()
      await botao('Mover ficha 2').tap()
      await botao('Mover ficha 4').tap()
      await comparar.tap()
      await expect(page.getByText(/Use só duas/).first()).toBeVisible()
      await botao('Devolver ficha 5').dragTo(origem)
      await comparar.tap()
      await expect(loja).toHaveCount(0)
      await expect(origem).toHaveCount(0)
      await expect(botao('Antes').getByLabel('2 fichas')).toBeVisible()
      await expect(botao('Agora').getByLabel('3 fichas')).toBeVisible()
      await botao('Antes').tap()
      await expect(botao('Antes')).toHaveAttribute('data-erro', 'true')
      await botao('Agora').tap()
      await expect(resultado).toHaveText('Aula concluída')
    })
  })
}
