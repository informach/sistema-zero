import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P4 Jornada (A3): os postos, o posto aberto com a trilha 2D e 3D, a Jornada do professor e o
// cartão da aula (BNCC e o que o tablet da escola faz com ela).
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/jornada-browser.tsx',
    artifacts: 'p4-jornada',
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, capture }) => {
    await page.getByRole('heading', { name: 'Faísca', level: 2 }).waitFor()
    await page.getByText('Você: 2 de 4 aulas').waitFor()
    await page.getByText('Você fez · atribuída ao 5º A e ao 5º B').waitFor()
    await page.getByText('Você ainda não fez · em andamento no 5º B').waitFor()
    await page.getByText('EF05CO04').waitFor()
    await page.getByText('Abre para ler').waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Faísca' }).getAttribute('aria-current'),
      'page',
    )
    await capture('jornada')
  },
)
