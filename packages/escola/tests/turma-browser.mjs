import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P2 A turma (A3): a atividade atribuída com os primeiros alunos, os rascunhos, as anteriores e o
// andamento; a aba Alunos com a situação de cada matrícula.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/turma-browser.tsx',
    artifacts: 'p2-turma',
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: '5º B · 22 alunos' }).waitFor()
    await page.getByText('Jornada · A Chave do Farol · aula 3: A luz do farol').waitFor()
    await page.getByText('Mostrando 6 de 22.').waitFor()
    await page.getByText('Feita antes', { exact: true }).waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Começar a aula' }).getAttribute('href'),
      '/turmas/44444444-4444-4444-8444-000000000003/aula',
    )
    await capture('turma')
    await page.goto(`${origin}/?parte=alunos`)
    await page.getByText('Esperando o acesso').waitFor()
    assert.equal(await page.getByText('Estuda na turma').count(), 3)
    await capture('turma-alunos')
  },
)
