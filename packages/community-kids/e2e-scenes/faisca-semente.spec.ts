import { expect, test } from '@playwright/test'

for (const [width, height] of [
  [390, 844],
  [768, 1024],
  [1366, 900],
] as const) {
  test.describe(`Semente em ${width}px`, () => {
    test.use({ viewport: { width, height }, hasTouch: true })
    test('corrige vagas ocupadas, conta os dias e conclui pelo manifesto', async ({ page }) => {
      await page.goto('/faca-voce?manifesto=matematica-olimpica/9')
      const tocar = async (nome: string) =>
        page.getByRole('button', { name: nome, exact: true }).tap()
      const carta = (id: string) => page.locator(`[data-fg-figura="${id}"]`)
      const resultado = page.getByLabel('Resultado da aula')
      const plantar = carta('plantar')
      const regar = carta('regar')
      await expect(plantar).toBeVisible()
      await regar.dragTo(page.getByRole('button', { name: 'Primeiro', exact: true }))
      await expect(regar).toHaveAccessibleName('Regar, no lugar primeiro')
      await plantar.tap()
      await tocar('Depois')
      await carta('broto').tap()
      await tocar('Por último')
      await expect(page.locator('[data-fg-figura].fg-wrong')).toHaveCount(2)
      // Toque no centro da carta que cobre a vaga. Disparar .click() no
      // botão por baixo dela no DOM deixava o defeito passar despercebido.
      if (width === 1366) await plantar.dragTo(regar)
      else {
        await plantar.tap()
        await regar.tap()
      }
      await expect(plantar).toHaveAccessibleName('Plantar a semente, no lugar primeiro')
      await expect(regar).toHaveAccessibleName('Regar, no lugar depois')
      await expect(resultado).toHaveText('Momento passed')
      await tocar('Agora outro caso')
      const dia = (n: number) => page.getByRole('button', { name: new RegExp(`^Dia ${n}(,|$)`) })
      const inicio = page.locator('[data-fg-inicio="2"]')
      await expect(page.getByText('Toque no dia logo depois de plantar.')).toBeVisible()
      await expect(inicio).toBeVisible()
      await dia(1).tap()
      await expect(dia(1)).toHaveClass(/fg-wrong/)
      await expect(inicio).toBeVisible()
      await dia(5).tap()
      await expect(dia(5)).toHaveClass(/fg-wrong/)
      await expect(dia(1)).toHaveAttribute('aria-pressed', 'false')
      await dia(2).tap()
      await expect(inicio).toHaveCount(0)
      await expect(dia(5)).toHaveAttribute('aria-pressed', 'false')
      await dia(2).tap()
      await expect(page.locator('[data-fg-x]')).toHaveCount(1)
      await dia(3).tap()
      await expect(page.getByText('Agora toque no dia do broto e pare.')).toBeVisible()
      await expect(page.getByRole('button', { name: '3', exact: true })).toHaveCount(0)
      await dia(4).tap()
      await expect(page.locator('[data-fg-x]')).toHaveCount(3)
      await expect(
        page.getByText('Conte os xis. Toque na carta com essa quantidade de bolinhas.'),
      ).toBeVisible()
      await expect(dia(4)).toBeDisabled()
      await tocar('4')
      await expect(page.getByRole('button', { name: '4', exact: true })).toHaveClass(/fg-wrong/)
      await tocar('3')
      await expect(resultado).toHaveText('Aula concluída')
    })
  })
}
