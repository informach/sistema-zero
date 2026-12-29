import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('Mesada do Educa+, quem devolve e os títulos do Tesouro', async ({ page }, info) => {
  await page.goto('/faca-voce?manifesto=explorador/educacao-financeira/15')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = (name: string) => btn(name).tap()
  const mesa = page.locator('.ex-fin')
  const cards = mesa.locator('.ex-cartoes button')
  const shot = async (nome: string) => {
    await mesa.screenshot({ path: info.outputPath(`${nome}.png`), animations: 'disabled' })
  }
  const par = async (i: number, grupo: string) => {
    await cards.nth(i).tap()
    await tap(grupo)
  }

  const vals = mesa.locator('tbody td')
  await expect(vals).toHaveText(['Guarda', '?', '?', 'Ainda não', '?', '?'])
  await shot('antes')
  await tap('5 anos')
  await expect(vals).toHaveText(['Guarda', 'Recebe por mês', '?', 'Ainda não', 'Todo mês', '?'])
  await shot('recebe')
  await tap('Depois')
  await expect(vals).toHaveText([
    'Guarda',
    'Recebe por mês',
    'Já recebeu',
    'Ainda não',
    'Todo mês',
    'Acabou',
  ])
  await shot('depois')
  await tap('Para sempre')
  await expect(btn('Para sempre')).toHaveAttribute('data-erro', 'true')
  await tap('Durante 5 anos')
  await tap('Sim, a vaga é certa')
  await tap('Não, ele só ajuda a pagar')
  await tap('Agora outro caso')
  await shot('setas')
  await par(0, 'O governo devolve')
  await par(1, 'O banco devolve')
  await par(2, 'O banco devolve')
  await tap('Conferir')
  await expect(cards.last()).toHaveAttribute('data-erro', 'true')
  await par(2, 'O governo devolve')
  await tap('Conferir')
  await tap('Renda fixa')
  await tap('Agora um desafio')
  await shot('nomes')
  await par(0, 'Tesouro Selic')
  await par(1, 'Tesouro Prefixado')
  await par(2, 'Tesouro IPCA+')
  await tap('Conferir')
  await tap('No dia da compra')
  await expect(btn('No dia da compra')).toHaveAttribute('data-erro', 'true')
  await tap('Só depois')
  await expect(page.getByText(/O Tesouro Selic acompanha a Selic/).first()).toBeVisible()
})
