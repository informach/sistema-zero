import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G9 Alunos e famílias: a lista e o aluno escolhido com mudar de turma e encerrar a matrícula.
const THEO = 'ffffffff-ffff-4fff-8fff-000000000005'
const MATRICULA = 'eeeeeeee-eeee-4eee-8eee-000000000005'
const posts = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/alunos-browser.tsx',
    artifacts: 'g9-alunos',
    async api(request, url, send) {
      posts.push({ path: url.pathname, body: await bodyOf(request) })
      if (url.pathname === `/api/escola/matriculas/${MATRICULA}/mudar`) return send({ student: {} })
      if (url.pathname === `/api/escola/matriculas/${MATRICULA}/encerrar`)
        return send({ student: {} })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Alunos e famílias' }).waitFor()
    await page.getByText('Crachá: Bruno T.').waitFor()
    await capture('alunos')
    await page.goto(`${origin}/?aluno=${THEO}`)
    await page.getByRole('heading', { name: 'Theo Almeida Costa' }).waitFor()
    await page.getByText('Desligada (5º ano)').waitFor()
    await capture('alunos-escolhido')
    await page.getByRole('button', { name: 'Mudar de turma' }).click()
    await page.getByLabel('Nova turma de Theo').selectOption({ label: '5º A' })
    await page.getByRole('button', { name: 'Mudar', exact: true }).click()
    await page.getByText('Theo mudou de turma e levou tudo junto.').waitFor()
    assert.deepEqual(posts.at(-1), {
      path: `/api/escola/matriculas/${MATRICULA}/mudar`,
      body: { classId: '44444444-4444-4444-8444-000000000002' },
    })
    await page.getByRole('button', { name: 'Encerrar matrícula' }).click()
    await page.getByText('Encerrar a matrícula de Theo e liberar a vaga hoje?').waitFor()
    await page.getByRole('button', { name: 'Sim, encerrar' }).click()
    await page.getByText('A matrícula de Theo foi encerrada.').waitFor()
  },
)
