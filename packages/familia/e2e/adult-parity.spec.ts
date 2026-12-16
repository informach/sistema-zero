import { expect, test } from '@playwright/test'

// Genuine local auth/members/gateway; no browser route mocks or forged authentication.
test.beforeEach(async ({ page }) => {
  await page.goto('/login')
  await page
    .getByLabel('E-mail', { exact: true })
    .fill(process.env.COMMUNITY_PARITY_EMAIL ?? 'qa-adult@example.invalid')
  await page
    .getByLabel('Senha', { exact: true })
    .fill(process.env.COMMUNITY_PARITY_PASSWORD ?? 'Local-QA-adult-2026!')
  await page.getByRole('button', { name: 'Entrar', exact: true }).click()
  await page.waitForURL((url) => url.pathname === '/' || url.pathname === '/boas-vindas')
  if (new URL(page.url()).pathname === '/boas-vindas') {
    await page.getByRole('textbox', { name: 'Apelido público' }).fill('Criador de teste')
    await page.getByText('Criar jogos eu mesmo', { exact: true }).click()
    await page.getByRole('button', { name: 'Continuar', exact: true }).click()
  }
  await expect(page).toHaveURL(/\/$/)
  await expect(page.getByText('Quem vai criar hoje?', { exact: true })).toHaveCount(0)
})

test('adult enters as the account, sees persisted progress and the Realizador band tools', async ({
  page,
}) => {
  await page.goto('/aprender/percurso')
  await expect(page.getByRole('heading', { name: 'Seu percurso', exact: true })).toBeVisible()
  const progress = await page.evaluate(async () => {
    const response = await fetch('/api/members/gamification/me')
    return { status: response.status, body: await response.json() }
  })
  expect(progress.status).toBe(200)
  // Trilhas por faixa (T8): o adulto é Realizador, a faixa com as ferramentas todas.
  expect(progress.body.tools.band).toBe('realizador')
  expect(progress.body.tools.capabilities).toContain('studio')
  await page.goto('/criar')
  await expect(page.getByRole('heading', { name: 'Criar', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /Estúdio/ }).first()).toBeVisible()
  for (const path of ['/api/members/gamification/me', '/api/members/avatar', '/api/certificates']) {
    const status = await page.evaluate(async (url) => (await fetch(url)).status, path)
    expect(status, path).toBe(200)
  }
})

test('a página da família alcança as três operações de perfil pelo BFF', async ({ page }) => {
  // Dados inválidos param no contrato do shell sem alterar a criança usada pela suíte.
  const statuses = await page.evaluate(async () => {
    const send = async (path: string, method: string) =>
      (
        await fetch(path, {
          method,
          headers: { 'content-type': 'application/json' },
          body: method === 'DELETE' ? undefined : '{}',
        })
      ).status
    return Promise.all([
      send('/api/profiles', 'POST'),
      send('/api/profiles/id-invalido', 'PATCH'),
      send('/api/profiles/id-invalido', 'DELETE'),
    ])
  })
  expect(statuses).toEqual([400, 400, 400])
})
