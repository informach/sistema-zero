import { expect, test } from '@playwright/test'

// Desde o acesso infantil por aparelho (10/10/2026), `/login` é a escolha entre as duas entradas.
// A entrada do aluno depende do servidor (reconhecer o navegador). A do responsável saiu do Kids
// (proposta Família #32, fase 1): o cartão e o antigo `/login/responsavel` levam ao login do
// Sistema Zero Família (`COMMUNITY_URL` do `playwright.config.ts`, onde nada responde).
const FAMILIA = 'http://127.0.0.1:3999'

test('login oferece as duas entradas e o responsável vai para o Sistema Zero Família', async ({
  page,
}) => {
  await page.goto('/login')

  await expect(page.getByRole('heading', { name: 'Quem vai entrar?' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Eu sou criador\(a\)/ })).toBeVisible()
  await expect(page.getByRole('link', { name: /Eu sou responsável/ })).toHaveAttribute(
    'href',
    `${FAMILIA}/login`,
  )
})

test('as entradas antigas do responsável redirecionam para o Família, sem sessão', async ({
  request,
}) => {
  const cases: [string, string][] = [
    ['/login/responsavel?next=%2Fpais%2Fconta', `${FAMILIA}/login?next=%2Fconta`],
    ['/redefinir-senha?token=abc123', `${FAMILIA}/redefinir-senha?token=abc123`],
    ['/esqueci-senha', `${FAMILIA}/esqueci-senha`],
    ['/convite/responsavel', `${FAMILIA}/convite/responsavel`],
    ['/pais/conta/planos', `${FAMILIA}/conta/compras`],
  ]
  for (const [from, to] of cases) {
    const response = await request.get(from, { maxRedirects: 0 })
    expect([303, 307, 308]).toContain(response.status())
    expect(response.headers().location).toBe(to)
  }
})
