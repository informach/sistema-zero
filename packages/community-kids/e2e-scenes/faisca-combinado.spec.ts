import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Combinado do Faísca em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('empresta, devolve e identifica quem assumiu o combinado na cidade', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=educacao-financeira/5')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')

      const errar = async (nome: string) => {
        await botao(nome).tap()
        await expect(botao(nome)).toHaveAttribute('data-erro', 'true')
      }
      const comFicha = (nome: string) =>
        botao(nome).getByRole('img', { name: 'Carteira com uma ficha' })
      await expect(comFicha('Debinha')).toBeVisible()
      await errar('Debinha')
      await botao('Dedé').tap()
      await expect(comFicha('Dedé')).toBeVisible()
      await errar('Dedé')
      await botao('Debinha').tap()
      await expect(comFicha('Debinha')).toBeVisible()
      await expect(resultado).toHaveText('Momento passed')
      await botao('Agora outro caso').tap()
      const ida = page.getByRole('img', {
        name: 'Debinha envia duas fichas para o prédio azul do governo',
      })
      await expect(ida.locator('.ef-ficha')).toHaveCount(2)
      await expect(ida.locator('img:last-child.ef-picture')).toBeVisible()
      await errar('Caixa')
      await botao('Governo').tap()
      await expect(botao('Debinha')).toBeVisible()
      await expect(ida.locator('img:last-child.ef-picture')).toBeVisible()
      await errar('Debinha')
      await botao('Governo').tap()
      await expect(resultado).toHaveText('Aula concluída')
    })
  })
}
