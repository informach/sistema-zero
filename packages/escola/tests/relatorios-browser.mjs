import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G12 Relatórios: as abas, as contas e os links da planilha e do PDF (a montagem é provada em
// `relatorio-server.test.ts` e `gestao-telas-3.test.tsx`).
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/relatorios-browser.tsx',
    artifacts: 'g12-relatorios',
    api: async (_request, _url, send) => send({ error: { code: 'NOT_FOUND' } }, 404),
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Relatórios' }).waitFor()
    await page.getByText('EF04CO01').waitFor()
    await page.getByText('2 de 24').waitFor()
    assert.match(
      await page.getByRole('link', { name: 'Baixar em PDF' }).getAttribute('href'),
      /formato=pdf/,
    )
    await capture('relatorios-bncc')
    await page.goto(`${origin}/?aba=uso`)
    await page.getByRole('heading', { name: 'Atividades da escola no período' }).waitFor()
    await capture('relatorios-uso')
    await page.goto(`${origin}/?aba=habilidades`)
    await page.getByText('As habilidades do Mapa ainda não aparecem aqui').waitFor()
  },
)
