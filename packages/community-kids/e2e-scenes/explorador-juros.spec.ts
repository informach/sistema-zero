import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
test('O juro das duas rodadas e o total que cresce em cada trilha', async ({ page }, info) => {
  await page.goto('/faca-voce?manifesto=explorador/educacao-financeira/7')
  const btn = (name: string) => page.getByRole('button', { name, exact: true })
  const tap = (name: string) => btn(name).tap()
  const mesa = page.locator('.ex-fin')
  const shot = async (nome: string) =>
    mesa.screenshot({ path: info.outputPath(`${nome}.png`), animations: 'disabled' })
  const rodadas = async (inicio: string, a: string, b: string) => {
    const valores = mesa.locator('tbody td')
    await expect(valores).toHaveText([inicio, '?', '?', inicio, '?', '?'])
    await tap('1ª')
    await expect(valores).toHaveText([inicio, a, '?', inicio, b, '?'])
    await tap('2ª')
  }
  const corrigir = async (erro: string, certa: string) => {
    await tap(erro)
    await expect(btn(erro)).toHaveAttribute('data-erro', 'true')
    await tap(certa)
  }
  await btn('1ª').waitFor()
  await shot('emprestimo')
  await rodadas('10', '10', '11')
  await expect(mesa.locator('tbody td')).toHaveText(['10', '10', '10', '10', '11', '12'])
  await shot('diferenca')
  await corrigir('12 fichas', '2 fichas')
  await corrigir('12', '13')
  await tap('Agora outro caso')
  await rodadas('2', '4', '4')
  await expect(mesa.locator('tbody td')).toHaveText(['2', '4', '6', '2', '4', '8'])
  await shot('trilhas')
  await corrigir('Na 1ª', 'Na 2ª')
  await corrigir('Mais 4', 'Mais 8')
  await expect(page.getByText(/Oito mais oito/).first()).toBeVisible()
})
