import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G4 A unidade usando só com professores: as vagas reservadas e o caminho para começar.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/so-professores-browser.tsx',
    artifacts: 'g4-so-professores',
    api: async (_request, _url, send) => send({ error: { code: 'NOT_FOUND' } }, 404),
  },
  async ({ page, capture }) => {
    await page.getByRole('heading', { name: 'Bom dia, Sérgio' }).waitFor()
    await page.getByText('0 de 20').waitFor()
    await page.getByText('Espaço reservado no seu plano').waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Criar a primeira turma' }).getAttribute('href'),
      '/turmas',
    )
    await capture('so-professores')
  },
)
