import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P3 Atividades (A3): o catálogo da Biblioteca Escolar contratada, o guia da atividade escolhida e o
// filtro do tempo; a turma sem a biblioteca vai para as Trilhas.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/atividades-browser.tsx',
    artifacts: 'p3-atividades',
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByText('Biblioteca Escolar · 5º A e 5º B').waitFor()
    await page.getByText('Atribuída ao 5º A').waitFor()
    await page.getByText('Guia do professor').waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Atribuir', exact: true }).getAttribute('href'),
      '/atividades/atribuir?atividade=cccccccc-cccc-4ccc-8ccc-000000000001',
    )
    await capture('atividades')
    await page.goto(`${origin}/?tempo=30`)
    await page.getByRole('heading', { name: 'Pizzaria das frações', level: 2 }).waitFor()
    assert.equal(await page.getByText('Mercadinho do troco').count(), 0)
    await page.goto(`${origin}/?sem=1`)
    await page.getByText('A Biblioteca Escolar não foi contratada para as suas turmas').waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Ir para as Trilhas' }).getAttribute('href'),
      '/trilhas',
    )
    await capture('atividades-sem-biblioteca')
  },
)
