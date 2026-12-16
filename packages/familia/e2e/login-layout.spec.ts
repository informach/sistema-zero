import { expect, test } from '@playwright/test'

const login = '/login?next=%2Fminha-familia'

test('a apresentação usa a moldura marinho e deixa a folha de entrada à direita', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto(login)
  const panel = page.getByRole('complementary')
  await expect(panel).toHaveCSS('background-color', 'rgb(1, 44, 115)')
  await expect(panel.getByRole('heading')).toHaveCSS('color', 'rgb(255, 255, 255)')
  await expect(panel.getByRole('listitem')).toHaveCount(3)
  await expect(panel.getByRole('img')).toHaveAttribute('src', /fundo-escuro\.svg$/)
  const submit = page.getByRole('button', { name: 'Entrar', exact: true })
  await expect(submit).toBeInViewport()
  const box = await panel.boundingBox()
  expect(box?.x).toBe(0)
  expect((await submit.boundingBox())?.x).toBeGreaterThan(box?.width ?? 0)
})

test('no celular, ajuda e primeiro acesso ficam à vista e o código preserva o e-mail', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(login)
  await expect(page.locator('aside')).toBeHidden()
  await expect(page.getByRole('img', { name: 'Sistema Zero Família' })).toBeVisible()
  const help = page.getByRole('link', { name: 'Ver ajuda' })
  await expect(help).toBeInViewport({ ratio: 1 })
  await expect(help).toHaveAttribute('href', '/ajuda/entrar')
  const signup = page.getByRole('link', { name: 'Criar a conta' })
  await expect(signup).toBeInViewport({ ratio: 1 })
  await expect(signup).toHaveAttribute('href', '/criar-conta?next=%2Fminha-familia')

  const email = page.getByLabel('E-mail', { exact: true })
  await email.fill('teste@example.org')
  const first = page.getByRole('button', { name: /Primeiro acesso/ })
  await expect(first).toBeInViewport({ ratio: 1 })
  await first.press('Enter')
  await expect(email).toBeFocused()
  await expect(email).toHaveValue('teste@example.org')
  await expect(page.getByRole('button', { name: 'Código por e-mail' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: 'Enviar código' })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 568 })
  await page.getByRole('button', { name: 'Com senha' }).click()
  await expect(page.getByLabel('Senha', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})
