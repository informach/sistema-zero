import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G7 Turmas: os cartões, a dica do Zappy por ano escolar e criar turma com quem dá aula.
const posts = []
const NOVA = '44444444-4444-4444-8444-000000000009'
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/turmas-browser.tsx',
    artifacts: 'g7-turmas',
    async api(request, url, send) {
      posts.push({ method: request.method, path: url.pathname, body: await bodyOf(request) })
      if (url.pathname === '/api/escola/turmas') return send({ class: { id: NOVA } }, 201)
      if (url.pathname.startsWith(`/api/escola/turmas/${NOVA}/professores/`))
        return send({ class: { id: NOVA } })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Turmas', exact: true }).waitFor()
    await page.getByText('Ano letivo de 2027 · 4 turmas · 88 alunos').waitFor()
    await capture('turmas')
    await page.getByLabel('Nome').fill('6º B')
    await page.getByLabel('Ano escolar').selectOption('ef6')
    await page
      .getByText('só funciona quando o professor liga durante a aula', { exact: false })
      .waitFor()
    await page.getByLabel('Quem dá aula').selectOption({ label: 'Marcos Lima' })
    await page.getByRole('button', { name: 'Criar turma' }).click()
    await page.getByText('Turma 6º B criada.').waitFor()
    assert.deepEqual(posts.map((p) => `${p.method} ${p.path}`).slice(0, 2), [
      'POST /api/escola/turmas',
      `PUT /api/escola/turmas/${NOVA}/professores/22222222-2222-4222-8222-000000000005`,
    ])
    assert.equal(posts[0].body.grade, 'ef6')
    await page.goto(`${origin}/?vazio=1`)
    await page.getByText('Nenhum ano letivo ainda').waitFor()
    await capture('turmas-sem-ano')
  },
)
