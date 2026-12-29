import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P9 Formação (A3): a trilha em andamento, as trilhas com o progresso, os encontros, o caminho para
// as Trilhas e o certificado; sem trilha publicada, o texto do que vem.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/formacao-browser.tsx',
    artifacts: 'p9-formacao',
    async api(_request, url, send) {
      if (url.pathname.endsWith('/download'))
        return send('%PDF-1.4 certificado', 200, {
          'content-type': 'application/pdf',
          'content-disposition': 'attachment; filename="certificado.pdf"',
        })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByText('Mediador de criação · aula 2: Perguntar em vez de resolver').waitFor()
    await page.getByText('Revisão do primeiro mês').waitFor()
    await page.getByRole('heading', { name: 'As trilhas das suas turmas' }).waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Ir para as Trilhas' }).getAttribute('href'),
      '/trilhas',
    )
    await capture('formacao')
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Baixar o certificado' }).click(),
    ])
    assert.equal(download.suggestedFilename(), 'certificado.pdf')
    await page.goto(`${origin}/?vazio=1`)
    await page.getByText('As trilhas da formação ainda não foram publicadas').waitFor()
    await capture('formacao-vazio')
  },
)
