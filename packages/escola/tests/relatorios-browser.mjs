import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G12 Relatórios: o filtro das habilidades, as contas e os botões da planilha e do PDF (a montagem é provada em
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
    // U3d: cada habilidade com os itens, quem concluiu sozinho e quem concluiu com apoio.
    await page.getByRole('columnheader', { name: 'Concluíram sozinhos' }).waitFor()
    const cells = await page
      .getByRole('row')
      .filter({ hasText: 'EF04CO01' })
      .getByRole('cell')
      .allTextContents()
    assert.deepEqual([cells[0], cells[2], cells[3], cells[4]], ['EF04CO01', '1', '1', '0'])
    await capture('relatorios-bncc')
    await page.getByRole('button', { name: 'Baixar em PDF' }).click()
    await page
      .getByRole('alert')
      .filter({ hasText: 'Os relatórios são da gestão e da coordenação desta escola.' })
      .waitFor()
    assert.match(asked.at(-1) ?? '', /^\/api\/escola\/relatorios\?.*formato=pdf/)
    await capture('relatorios-recusa')
    await page.getByRole('heading', { name: 'Atividades da escola no período' }).waitFor()
    await capture('relatorios-uso')
    // U3: só as competências socioemocionais, registradas como prática, sem nota.
    await page.goto(`${origin}/?componente=socioemocionais`)
    await page.getByText('Persistir diante do erro').waitFor()
    await page.getByText('registrado como prática, sem nota').waitFor()
  },
)
