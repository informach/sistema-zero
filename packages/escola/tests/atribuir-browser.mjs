import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P5 Atribuir atividade (A3): alguns alunos, a instrução, o prazo e atribuir; o BFF falso devolve
// a atividade criada e a tela vai para o resultado.
const posts = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/atribuir-browser.tsx',
    artifacts: 'p5-atribuir',
    async api(request, url, send) {
      posts.push({ path: url.pathname, body: await bodyOf(request) })
      if (url.pathname === '/api/escola/atividades')
        return send({ activity: { id: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000011' } }, 201)
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, capture }) => {
    await page.getByRole('heading', { name: 'Atribuir atividade' }).waitFor()
    await page.getByText('3 alunos com a Biblioteca Escolar contratada').waitFor()
    await page.getByText('Funciona nos tablets da escola').waitFor()
    await capture('atribuir')
    await page.getByRole('radio', { name: /Alguns alunos/ }).check()
    await page.getByRole('checkbox', { name: 'Ana Clara Ferreira' }).check()
    await page.getByRole('checkbox', { name: 'Bruno Tavares' }).check()
    await page
      .getByLabel('O que você quer que a turma faça')
      .fill('Monte a fábrica e teste com 3 × 4, 4 × 3 e um caso que você inventar.')
    await page.getByLabel('Prazo').fill('2027-03-12')
    await capture('atribuir-alguns')
    await page.getByRole('button', { name: 'Atribuir a 2 alunos' }).click()
    await page.waitForURL(/\/atividades\/aaaaaaaa-aaaa-4aaa-8aaa-000000000011$/)
    const sent = posts.find((p) => p.path === '/api/escola/atividades')?.body
    assert.equal(sent.audience, 'alunos')
    assert.equal(sent.open, true)
    assert.equal(sent.dueOn, '2027-03-12')
    assert.deepEqual(sent.content, {
      kind: 'biblioteca_atividade',
      activityId: 'cccccccc-cccc-4ccc-8ccc-000000000001',
    })
    assert.equal(sent.enrollmentIds.length, 2)
    assert.match(sent.requestId, /^[0-9a-f-]{36}$/)
  },
)
