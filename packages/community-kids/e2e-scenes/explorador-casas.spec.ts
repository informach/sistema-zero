import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('As casas do número, com nova tentativa', async ({ page }, info) => {
  await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/1')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = (name: string) => btn(name).tap()
  const casa = async (n: number, nome: string) => {
    await tap(`Cartão ${n}`)
    await tap(`Casa das ${nome}, vazia`)
  }
  await expect(btn('Cartão 2')).toBeVisible()
  await page.screenshot({ path: info.outputPath('inicio.png'), animations: 'disabled' })
  const largura = (await btn('Cartão 5').boundingBox())?.width ?? 0
  expect(largura).toBeGreaterThanOrEqual(44)
  await casa(5, 'centenas')
  await casa(2, 'dezenas')
  await expect(btn('Casa das centenas, com cartão')).toBeVisible()
  await casa(3, 'dezenas')
  await casa(2, 'unidades')
  await expect(page.getByText(/cinco centenas/i).first()).toBeVisible()
  await tap('Agora outro caso')
  await page.setViewportSize({ width: 1280, height: 850 })
  await page.screenshot({ path: info.outputPath('maior.png'), animations: 'disabled' })
  await casa(0, 'centenas')
  await expect(btn('Casa das centenas, vazia')).toBeVisible()
  await casa(5, 'centenas')
  await casa(4, 'dezenas')
  await casa(0, 'unidades')
  await expect(page.getByText(/540 é o maior/).first()).toBeVisible()
})
