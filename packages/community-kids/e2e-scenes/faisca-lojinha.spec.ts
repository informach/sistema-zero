import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Lojinha do Faísca em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('paga, corrige o excesso e encontra o que sobrou nas duas compras', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=educacao-financeira/1')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')
      const origem = page.locator('[data-fg-drop="fonte"]')
      const loja = page.locator('[data-fg-drop="destino"]')
      for (const [nome, preco, confirmar] of [
        ['ficha', 3, 'Pagar'],
        ['bolinha', 2, 'Enviar'],
      ] as const) {
        if (nome === 'bolinha') await botao('Agora outro caso').tap()
        const mover = (i: number) => botao(`Mover ${nome} ${i}`)
        await expect(botao(confirmar)).toBeDisabled()
        await expect(loja.locator('.ef-hole')).toHaveCount(preco)
        await expect(origem.locator('.ef-coin')).toHaveCount(5)
        await mover(5).dragTo(loja)
        await botao(confirmar).tap()
        await expect(page.getByText(/Ainda falta|Mande mais uma/).first()).toBeVisible()
        for (let i = 1; i <= preco; i++) await mover(i).tap()
        await botao(confirmar).tap()
        await expect(page.getByText(/Passou do preço|Foram bolinhas demais/).first()).toBeVisible()
        await botao(`Devolver ${nome} 5`).dragTo(origem)
        await expect(origem.locator('.ef-coin')).toHaveCount(5 - preco)
        await botao(confirmar).tap()
        await expect(origem.locator('.ef-label svg')).toHaveCount(2)
        await botao(String(preco)).tap()
        await expect(botao(String(preco))).toHaveAttribute('data-erro', 'true')
        await botao(String(5 - preco)).tap()
        await expect(resultado).toHaveText(nome === 'ficha' ? 'Momento passed' : 'Aula concluída')
      }
    })
  })
}
