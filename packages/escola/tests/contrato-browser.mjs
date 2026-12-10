import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G5 Contrato e vagas: o preço por faixa, as cobranças com o Pix; e o estado sem contrato.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/contrato-browser.tsx',
    artifacts: 'g5-contrato',
    api: async (_request, _url, send) => send({ error: { code: 'NOT_FOUND' } }, 404),
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Contrato e vagas' }).waitFor()
    await page.getByText('38 vagas × R$ 109,00 (51ª a 88ª)').waitFor()
    await page.getByText('Vence em 10/03').waitFor()
    await capture('contrato')
    await page.getByRole('button', { name: 'Copiar o Pix' }).click()
    await page.getByRole('button', { name: 'Pix copiado' }).waitFor()
    assert.equal(
      await page.evaluate(() => navigator.clipboard.readText()),
      '00020126580014br.gov.bcb.pix0136ipe-amarelo-marco',
    )
    await page.goto(`${origin}/?vazio=1`)
    await page.getByText('Ainda não há contrato em vigor.').waitFor()
    await capture('contrato-sem-contrato')
  },
)
