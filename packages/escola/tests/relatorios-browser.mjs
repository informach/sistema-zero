import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G12 Relatórios: as abas, as contas e os botões da planilha e do PDF (a montagem é provada em
// `relatorio-server.test.ts` e `gestao-telas-3.test.tsx`). Revisão da A2: baixar é `fetch`, e a
// recusa do serviço aparece na página.
const asked = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/relatorios-browser.tsx',
    artifacts: 'g12-relatorios',
    api: async (_request, url, send) => {
      asked.push(`${url.pathname}${url.search}`)
      if (url.pathname === '/api/escola/relatorios')
        return send(
          {
            error: {
              code: 'FORBIDDEN',
              message: 'Os relatórios são da gestão e da coordenação desta escola.',
            },
          },
          403,
        )
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Relatórios' }).waitFor()
    await page.getByText('EF04CO01').waitFor()
    await page.getByText('2 de 24').waitFor()
    await capture('relatorios-bncc')
    await page.getByRole('button', { name: 'Baixar em PDF' }).click()
    await page
      .getByRole('alert')
      .filter({ hasText: 'Os relatórios são da gestão e da coordenação desta escola.' })
      .waitFor()
    assert.match(asked.at(-1) ?? '', /^\/api\/escola\/relatorios\?.*formato=pdf/)
    await capture('relatorios-recusa')
    await page.goto(`${origin}/?aba=uso`)
    await page.getByRole('heading', { name: 'Atividades da escola no período' }).waitFor()
    await capture('relatorios-uso')
    await page.goto(`${origin}/?aba=habilidades`)
    await page.getByText('As habilidades do Mapa ainda não aparecem aqui').waitFor()
  },
)
