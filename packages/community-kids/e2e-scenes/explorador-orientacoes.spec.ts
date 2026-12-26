import { expect, test } from '@playwright/test'

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

test('Finanças indica a próxima coluna antes de pedir a escolha', async ({ page }) => {
  await page.goto('/faca-voce?manifesto=explorador/educacao-financeira/4')
  const quadro = page.locator('.ex-fin')
  const pedido = quadro.getByRole('status')
  for (const nome of ['Entrega', 'Total']) {
    await expect(pedido).toHaveText(`Toque em ${nome} para abrir a próxima coluna.`)
    await expect(quadro.getByRole('button', { name: 'Ouvir o que fazer agora' })).toBeVisible()
    await quadro.getByRole('button', { name: nome, exact: true }).tap()
  }
  await expect(pedido).toHaveText('Compare os valores e toque na sua resposta.')
  await expect(quadro.getByText('Onde o total é menor?')).toBeVisible()
  await quadro.getByRole('button', { name: 'Loja A', exact: true }).tap()
  await expect(quadro.getByRole('button', { name: 'Loja A', exact: true })).toHaveAttribute(
    'data-erro',
    'true',
  )
  await quadro.getByRole('button', { name: 'Loja B', exact: true }).tap()
  await expect(page.getByText(/A entrega de A ficou grátis/).first()).toBeVisible()
})

test('No calendário, só se escolhe a resposta depois de andar do dia 3 até a festa', async ({
  page,
}) => {
  await page.goto('/faca-voce?manifesto=explorador/matematica-olimpica/17&momento=2')
  const andar = page.getByRole('button', { name: '+1 dia', exact: true })
  await expect(page.getByText(/Toque em .?\+1 dia.*festa/).first()).toBeVisible()
  const dia = page.getByRole('button', { name: 'Dia 4', exact: true })
  await expect.poll(async () => (await dia.boundingBox())?.width).toBeGreaterThan(32)
  await expect.poll(async () => (await andar.boundingBox())?.height).toBeGreaterThanOrEqual(44)
  await dia.tap()
  for (let i = 0; i < 7; i++) await andar.tap()
  await expect(page.getByText('quantos dias?', { exact: true })).toHaveCount(0)
  await andar.tap()
  await expect(page.getByText('quantos dias?', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: '10', exact: true }).tap()
  await expect(page.getByText(/Comece no dia 3 sem contar/).first()).toBeVisible()
  await page.getByRole('button', { name: '9', exact: true }).tap()
  await expect(page.getByText(/Do dia 3 ao dia 12/).first()).toBeVisible()
})
