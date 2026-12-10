import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G2 Primeiros passos da unidade: a tela real com a casca; dados de exemplo, sem rede.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/passos-browser.tsx',
    artifacts: 'g2-passos',
    api: async (_request, _url, send) => send({ error: { code: 'NOT_FOUND' } }, 404),
  },
  async ({ page, capture }) => {
    await page.getByRole('heading', { name: 'Primeiros passos da unidade' }).waitFor()
    await page.getByText('3 de 8 feitos').waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Continuar' }).getAttribute('href'),
      '/alunos/importar',
    )
    await page.getByText('Na primeira aula ninguém precisa de e-mail nem senha').waitFor()
    // Revisão final: o bilhete vai para casa antes da primeira aula no tablet.
    await page
      .getByText('Entregue os bilhetes às famílias antes da primeira aula no tablet')
      .waitFor()
    await capture('passos')
  },
)
