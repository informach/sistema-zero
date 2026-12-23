import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Pares em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('liga as flores às borboletas e põe o mesmo tanto de bolachas', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=matematica-olimpica/12')
      const botao = (name: string) => page.getByRole('button', { name, exact: true })
      const resultado = page.getByLabel('Resultado da aula')
      for (let i = 1; i <= 5; i++) {
        await botao(`Flor ${i}`).tap()
        await botao(`Borboleta ${i}`).tap()
      }
      await expect(page.locator('[data-fg-linhas="5"]')).toBeVisible()
      await expect(resultado).toHaveText('Momento passed')
      await botao('Agora outro caso').tap()

      const leva = async (bandeja: string) => {
        await botao('Bolacha no montinho').last().tap()
        // O meio da borda esquerda fica livre: no centro há casas e bolachas, e o canto é redondo.
        const caixa = await botao(bandeja).boundingBox()
        if (!caixa) throw new Error(`Sem ${bandeja} na tela`)
        await botao(bandeja).tap({ position: { x: caixa.width * 0.03, y: caixa.height / 2 } })
      }
      for (let i = 0; i < 3; i++) await leva('Bandeja em fila')
      for (let i = 0; i < 2; i++) await leva('Bandeja espalhada')
      const conferir = botao('Conferir')
      // O nome do botão cabe inteiro dentro dele, também no celular.
      expect(await conferir.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
      await conferir.tap()
      await expect(
        page.getByText('Sobrou uma sem par. Ainda não é o mesmo tanto.', { exact: true }),
      ).toBeVisible()
      await leva('Bandeja espalhada')
      await conferir.tap()
      await expect(resultado).toHaveText('Aula concluída')
    })
  })
}
