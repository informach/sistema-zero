import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

for (const [index, steps] of [
  ['Cima', 'Direita', 'Direita'],
  ['Direita', 'Cima', 'Direita'],
  ['Direita', 'Direita', 'Cima'],
].entries()) {
  test(
    'A entrega aceita o caminho ' + (index + 1) + ' e permite desviar da pedra',
    async ({ page }) => {
      test.setTimeout(65000)
      page.setDefaultTimeout(12000)
      await page.goto('/faca-voce?manifesto=explorador/computacao/2')
      const button = (name: string) => page.getByRole('button', { name, exact: true })
      const run = button('Testar')
      const board = page.locator('.ix-mapa')
      await expect(run).toBeDisabled()
      for (const step of steps) await button(step).tap()
      await run.tap()
      await expect(page.getByText(/Entrega feita!/).first()).toBeVisible()
      await expect(board).toHaveAccessibleName(/linha 1, coluna 3/)
      const chegada = board.locator('div:has(> .ix-bot)')
      await expect(chegada.locator(':scope > svg')).toHaveCSS('position', 'absolute')
      expect(
        await chegada.evaluate((casa) => {
          const robo = casa.querySelector('.ix-bot')!.getBoundingClientRect()
          const alvo = casa.getBoundingClientRect()
          return robo.top >= alvo.top && robo.bottom <= alvo.bottom
        }),
      ).toBe(true)
      await button('Agora outro caso').tap()
      await expect(board).toHaveAccessibleName(/Pedra/)
      await expect(board.locator('svg ellipse')).toHaveCount(1)
      if (index === 0) await board.screenshot({ path: '../../tmp/exp2-pedra.png' })
      await run.tap()
      await expect(page.getByText(/A pedra está logo/).first()).toBeVisible()
      await expect(board).toHaveAccessibleName(/linha 2, coluna 1.*bloqueado/)
      await button('Cima').tap()
      await run.tap()
      await expect(board).toHaveAccessibleName(/linha 1, coluna 2.*bloqueado/)
      await button('Direita').tap()
      await run.tap()
      await expect(page.getByText('Aula concluída', { exact: true }).first()).toBeVisible()
    },
  )
}
