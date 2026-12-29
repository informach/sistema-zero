import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G1 Aceitar o convite: a tela real, CSS e fontes reais, BFF falso. Não qualifica o Auth nem o
// serviço das escolas (provas próprias em `escola-bff.test.ts` e no `institutions`).
const posts = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/convite-browser.tsx',
    artifacts: 'g1-convite',
    async api(request, url, send) {
      if (url.pathname === '/api/convite/aceitar') {
        const body = await bodyOf(request)
        posts.push(body)
        if (body.password === 'errada')
          return send(
            {
              error: {
                code: 'INVALID_CREDENTIALS',
                message: 'E-mail ou senha incorretos. Confira e tente de novo.',
              },
            },
            401,
          )
        return send({ accepted: true, session: false })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page
      .getByRole('heading', { name: 'Você recebeu um convite para a equipe da Escola Ipê Amarelo' })
      .waitFor()
    await page.getByText('Escola Ipê Amarelo · Unidade Centro').waitFor()
    await page.getByText('18 de dezembro de 2026').waitFor()
    await capture('convite')
    await page.getByLabel('E-mail').fill('renata.souza@ipeamarelo.edu.br')
    await page.getByLabel('Senha').fill('errada')
    await page.getByRole('button', { name: 'Entrar e aceitar o convite' }).click()
    await page
      .getByRole('alert')
      .getByText('E-mail ou senha incorretos. Confira e tente de novo.')
      .waitFor()
    await capture('convite-senha-errada')
    await page.getByLabel('Senha').fill('certa')
    await page.getByRole('button', { name: 'Entrar e aceitar o convite' }).click()
    await page.getByRole('heading', { name: 'Convite aceito.' }).waitFor()
    assert.equal(posts.at(-1).token, 'a'.repeat(43))
    assert.equal(posts.at(-1).mode, 'entrar')
    await page.goto(`${origin}/?estado=expired`)
    await page.getByText('Este convite venceu.').waitFor()
    assert.equal(await page.getByLabel('Senha').count(), 0)
    await capture('convite-vencido')
    await page.goto(`${origin}/?estado=not_found`)
    await page.getByText('Não encontramos este convite.').waitFor()
    await capture('convite-nao-encontrado')
  },
)
