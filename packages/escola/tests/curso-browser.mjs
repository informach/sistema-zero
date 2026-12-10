import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// A4: o curso no Escola (a trilha da formação) com o menu, as aulas com o estado em texto, a aula
// travada sem link e o "Continuar" para a aula de agora; sem a licença, o recado.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/curso-browser.tsx',
    artifacts: 'a4-curso',
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Mediador de criação', level: 1 }).waitFor()
    await page.getByText('Continue aqui · cerca de 12 min · material de apoio').waitFor()
    await page.getByText('Abre quando a anterior for concluída').waitFor()
    assert.equal(
      await page.getByRole('link', { name: 'Continuar' }).getAttribute('href'),
      '/formacao/cursos/mediador-de-criacao/aulas/aaaaaaaa-aaaa-4aaa-8aaa-000000000002',
    )
    assert.equal(await page.getByRole('link', { name: 'Testar com a turma' }).count(), 0)
    // O menu marca a Formação: o curso mora dentro da área. Nome exato: os dois "Voltar para a
    // Formação" da tela também contêm a palavra.
    assert.equal(
      await page.getByRole('link', { name: 'Formação', exact: true }).getAttribute('aria-current'),
      'page',
    )
    await capture('curso')
    await page.goto(`${origin}/?estado=recusa`)
    await page.getByText('Este curso não abre para a sua conta agora').waitFor()
    await capture('curso-recusa')
  },
)
