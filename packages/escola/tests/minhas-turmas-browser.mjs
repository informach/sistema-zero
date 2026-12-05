import assert from 'node:assert/strict'
import { runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P1 Minhas turmas (A3): as turmas da professora com o andamento, o que pede atenção, a aula de
// antes e a formação; sem turma, o próximo passo.
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/minhas-turmas-browser.tsx',
    artifacts: 'p1-minhas-turmas',
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Olá, Paula' }).waitFor()
    await page.getByText('Biblioteca Escolar · Grupos que multiplicam').waitFor()
    await page.getByText('Pede sua atenção').waitFor()
    // Revisão da A3: a conta vem do serviço das escolas, também a encerrada com recado sem ler.
    assert.equal(await page.getByText('1 trabalho pronto para você olhar').count(), 1)
    await page.getByText('1 recado de aluno para ler').waitFor()
    await page.getByText('2 recados de alunos para ler').waitFor()
    await page.getByText('A chave muda o curso, 5º B, encerrada.').waitFor()
    // A4: a aula de antes e a formação abrem a aula no Escola.
    assert.equal(
      await page.getByRole('link', { name: 'Fazer a aula 3 (40 min)' }).getAttribute('href'),
      '/jornada/cursos/a-chave-do-farol/aulas/bbbbbbbb-bbbb-4bbb-8bbb-000000000003',
    )
    assert.equal(
      await page.getByRole('link', { name: 'Continuar' }).getAttribute('href'),
      '/formacao/cursos/mediador-de-criacao/aulas/66666666-6666-4666-8666-000000000012',
    )
    assert.equal(await page.getByRole('link', { name: 'Começar a aula' }).count(), 2)
    await capture('minhas-turmas')
    await page.goto(`${origin}/?vazio=1`)
    await page.getByText('Você ainda não tem turma').waitFor()
    await capture('minhas-turmas-vazio')
  },
)
