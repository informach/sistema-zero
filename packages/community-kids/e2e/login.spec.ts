import { expect, test } from '@playwright/test'

const FAMILIA = 'http://127.0.0.1:3999'

test('o Kids abre o código diretamente e oferece um link para o Família', async ({ page }) => {
  await page.goto('/login?next=%2Fcursos%2Fexemplo%2Faulas%2F1')
  await expect(page.getByRole('textbox', { name: 'Código de acesso' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Quem vai entrar?' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Sou responsável/ })).toHaveAttribute(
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

test('no celular, a orientação do código ocupa a largura do formulário', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/login/aluno')
  const orientacao = page.locator('#study-code-help')
  await expect(orientacao).toBeVisible()
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 720 })
    const medidas = await orientacao.evaluate((texto) => ({
      instrucao: texto.clientWidth,
      formulario: document.querySelector('form')?.clientWidth,
      excesso: document.documentElement.scrollWidth - window.innerWidth,
    }))
    expect(medidas.instrucao).toBe(medidas.formulario)
    expect(medidas.excesso).toBe(0)
  }
})
