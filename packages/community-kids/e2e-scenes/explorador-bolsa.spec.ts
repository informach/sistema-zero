import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('Bolsa e placar · preço e grupo', async ({ page }, info) => {
  await page.goto('/faca-voce?manifesto=explorador/educacao-financeira/18')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = (name: string) => btn(name).tap()
  const mesa = page.locator('.ex-fin')
  const cards = mesa.locator('.ex-cartoes button')
  const shot = async (nome: string) => {
    await expect(cards.locator('img')).toHaveCount(nome === 'local' ? 2 : 3)
    await mesa.screenshot({ path: info.outputPath(`${nome}.png`), animations: 'disabled' })
  }
  const par = async (i: number, grupo: string) => {
    await cards.nth(i).tap()
    await tap(grupo)
  }

  await shot('regra')
  await par(0, 'Renda fixa')
  await par(1, 'Renda fixa')
  await par(2, 'Renda fixa')
  await tap('Conferir')
  await expect(cards.nth(1)).toHaveAttribute('data-erro', 'true')
  await par(1, 'Renda variável')
  await tap('Conferir')
  await tap('No CDB')
  await expect(btn('No CDB')).toHaveAttribute('data-erro', 'true')
  await tap('Na B3')
  await tap('Agora outro caso')
  await shot('local')
  await expect(mesa).not.toContainText('A B3 é um lugar')
  await par(1, 'Lugar')
  await par(0, 'Número')
  await tap('Conferir')
  await tap('Sim, todas subiram')
  await expect(btn('Sim, todas subiram')).toHaveAttribute('data-erro', 'true')
  await tap('Não, alguma pode ter caído')
  await expect(page.getByText(/mesmo quando uma das ações caiu/).first()).toBeVisible()
})
