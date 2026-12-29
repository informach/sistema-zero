import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('Sorveteria da Vila · preço e dividendo', async ({ page }, info) => {
  await page.goto('/faca-voce?manifesto=explorador/educacao-financeira/17')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = (name: string) => btn(name).tap()
  const mesa = page.locator('.ex-fin')
  const shot = async (nome: string) => {
    await expect(mesa.locator('th img')).toHaveCount(2)
    await expect(mesa.getByText('?', { exact: true })).toHaveCount(2)
    await mesa.screenshot({ path: info.outputPath(`${nome}.png`), animations: 'disabled' })
  }
  const erro = async (texto: string) => {
    await tap(texto)
    await expect(btn(texto)).toHaveAttribute('data-erro', 'true')
  }

  await shot('preco')
  const imagem = mesa.locator('th img').first()
  await expect(imagem).toHaveCSS('vertical-align', 'middle')
  expect((await imagem.boundingBox())?.width).toBeLessThanOrEqual(40)
  await tap('Depois')
  await expect(mesa.getByText('8', { exact: true })).toBeVisible()
  await erro('No verão')
  await tap('No frio')
  await erro('Só subir')
  await tap('Subir, cair ou ficar igual')
  await tap('Agora outro caso')
  await shot('lucro')
  await tap('Inverno')
  await erro('No inverno')
  await tap('No verão')
  await erro('Sim, todo verão')
  await tap('Não, depende da empresa')
  await expect(page.getByText(/maior, menor ou nem vir/).first()).toBeVisible()
})
