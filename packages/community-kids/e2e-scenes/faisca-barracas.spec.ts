import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Barracas do Faísca em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('compara os preços, vê as placas virarem e guarda na trilha', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=educacao-financeira/3')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')
      const precoDo = (nome: string) => botao(nome).locator('.ef-frente .ef-ficha')

      // Os pares só ficam visíveis se a primeira ficha de um lado está na linha da primeira do outro.
      // Espera a placa terminar de virar: no meio do movimento, a ficha ainda está fora do lugar.
      const alinhadas = () =>
        expect
          .poll(async () => {
            const [sol, lua] = await Promise.all(
              ['Sol', 'Lua'].map((nome) => precoDo(nome).first().boundingBox()),
            )
            return Math.abs((sol?.y ?? 0) - (lua?.y ?? 99))
          })
          .toBeLessThan(2)
      await expect(precoDo('Sol')).toHaveCount(2)
      await expect(precoDo('Lua')).toHaveCount(3)
      await alinhadas()
      await botao('Lua').tap()
      await expect(page.getByText('A Lua pede três fichas. Compare com o Sol.')).toBeVisible()
      await botao('Sol').tap()
      await expect(precoDo('Sol')).toHaveCount(4)
      await alinhadas()
      await botao('Lua').tap()
      await expect(resultado).toHaveText('Momento passed')

      await botao('Agora outro caso').tap()
      const chegaram = page.locator('[data-fg-drop="fonte"]')
      const trilha = page.locator('[data-fg-drop="destino"]')
      const guardadas = trilha.locator('.ef-lugar')
      await expect(guardadas).toHaveCount(2)
      await botao('Mover ficha 1').dragTo(trilha)
      await expect(guardadas).toHaveCount(3)
      await botao('Devolver ficha 1').dragTo(chegaram)
      await expect(guardadas).toHaveCount(2)
      await botao('Mover ficha 1').tap()
      await botao('Mover ficha 2').tap()
      const alvo = await botao('Devolver ficha 2').boundingBox()
      expect(Math.min(alvo?.width ?? 0, alvo?.height ?? 0)).toBeGreaterThanOrEqual(32)
      await botao('Conferir').tap()
      await botao('4').tap()
      await expect(botao('4')).toHaveAttribute('data-erro', 'true')
      await botao('2').tap()
      await expect(resultado).toHaveText('Aula concluída')
      await expect(guardadas).toHaveCount(6)
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth - innerWidth),
      ).toBeLessThanOrEqual(0)
    })
  })
}
