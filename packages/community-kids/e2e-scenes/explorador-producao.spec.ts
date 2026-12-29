import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('O pão, a bola e o serviço da oficina no PIB da Vila', async ({ page }, info) => {
  await page.goto('/faca-voce?manifesto=explorador/educacao-financeira/10')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = (name: string) => btn(name).tap()
  const mesa = page.locator('.ex-fin')
  const shot = async (nome: string) =>
    mesa.screenshot({ path: info.outputPath(`${nome}.png`), animations: 'disabled' })
  const corrigir = async (erro: string, certa: string) => {
    await tap(erro)
    await expect(btn(erro)).toHaveAttribute('data-erro', 'true')
    await tap(certa)
  }

  const par = async (i: number, g: string) => {
    await mesa.locator('.ex-cartoes button').nth(i).tap()
    await tap(g)
  }
  await expect(mesa.locator('.ex-cartoes img')).toHaveCount(3)
  await shot('roda')
  await par(0, 'Entra no PIB de hoje')
  await par(1, 'Só mudou de dono')
  await par(2, 'Só mudou de dono')
  await tap('Conferir')
  await expect(mesa.locator('.ex-cartoes button').last()).toHaveAttribute('data-erro', 'true')
  await shot('rever')
  await par(2, 'Entra no PIB de hoje')
  await tap('Conferir')
  await shot('casas')
  await corrigir('Sim, todas ganharam igual', 'Não, o PIB não mostra isso')
  await tap('Agora outro caso')
  await expect(mesa.locator('.ex-cartoes img')).toHaveCount(3)
  await shot('indices')
  await par(0, 'IPCA')
  await par(1, 'PIB')
  await par(2, 'IPCA')
  await tap('Conferir')
  await expect(mesa.locator('.ex-cartoes button').first()).toHaveAttribute('data-erro', 'true')
  await par(0, 'Selic')
  await tap('Conferir')
  await corrigir('Sim, sempre', 'Não, são contas diferentes')
  await expect(page.getByText(/Cada número responde/).first()).toBeVisible()
})
