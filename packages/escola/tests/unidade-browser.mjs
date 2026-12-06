import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G3 Visão da unidade: a tela real com a casca; e as partes que não carregaram, em texto.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/unidade-browser.tsx',
    artifacts: 'g3-unidade',
    api: async (_request, _url, send) => send({ error: { code: 'NOT_FOUND' } }, 404),
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Bom dia, Renata' }).waitFor()
    await page.getByText('86 de 88').waitFor()
    await page.getByText('Jornada · A Chave do Farol · aula 1').waitFor()
    await page.getByText('Tablet 08 sem uso há 12 dias').waitFor()
    assert.equal(
      await page
        .getByRole('link', { name: 'Visão da unidade', exact: true })
        .getAttribute('aria-current'),
      'page',
    )
    await capture('unidade')
    await page.goto(`${origin}/?falha=1`)
    await page.getByText('A lista dos tablets não carregou agora.').waitFor()
    await page.getByRole('alert').first().waitFor()
    await capture('unidade-sem-leitura')
  },
)
