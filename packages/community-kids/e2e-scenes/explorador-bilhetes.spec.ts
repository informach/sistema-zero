import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('Bilhetes do time e combinados dos adultos', async ({ page }, info) => {
  await page.goto('/faca-voce?manifesto=explorador/educacao-financeira/12')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = (name: string) => btn(name).tap()
  const mesa = page.locator('.ex-fin')
  const cards = mesa.locator('.ex-cartoes button')
  const shot = async (nome: string) => {
    await expect(cards.locator('img')).toHaveCount(3)
    await mesa.screenshot({ path: info.outputPath(`${nome}.png`), animations: 'disabled' })
  }
  const par = async (i: number, grupo: string) => {
    await cards.nth(i).tap()
    await tap(grupo)
  }

  await shot('jogo')
  await par(0, 'Só por gol')
  await par(1, 'Sempre igual')
  await par(2, 'Sempre igual')
  await tap('Conferir')
  await expect(cards.nth(1)).toHaveAttribute('data-erro', 'true')
  await par(1, 'Os dois juntos')
  await tap('Conferir')
  await tap('Sim, sempre')
  await expect(btn('Sim, sempre')).toHaveAttribute('data-erro', 'true')
  await tap('Não, algo pode dar errado')
  await tap('Agora outro caso')
  await shot('banco')
  await par(2, 'Híbrida')
  await par(1, 'Prefixada')
  await par(0, 'Pós-fixada')
  await tap('Conferir')
  await tap('Nenhuma delas')
  await expect(btn('Nenhuma delas')).toHaveAttribute('data-erro', 'true')
  await tap('A pós-fixada')
  await expect(page.getByText(/e aqui ela segue a Selic/).first()).toBeVisible()
})
