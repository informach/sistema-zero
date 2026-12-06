import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G6 Equipe: a lista, o convite (com o limite de professores) e tirar da equipe com confirmação.
const posts = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/equipe-browser.tsx',
    artifacts: 'g6-equipe',
    async api(request, url, send) {
      const body = request.method === 'POST' ? await bodyOf(request) : null
      posts.push({ path: url.pathname, body })
      if (url.pathname === '/api/escola/equipe/convites') {
        if (body.role === 'professor')
          return send(
            {
              error: {
                code: 'TEACHER_LIMIT',
                message:
                  'O plano já tem os 4 professores que cabem. Fale com a equipe do Sistema Zero.',
              },
            },
            409,
          )
        return send({ emailSent: true, person: { status: 'pending' } }, 201)
      }
      if (url.pathname.endsWith('/tirar')) return send({ person: { status: 'ended' } })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, capture }) => {
    await page.getByRole('heading', { name: 'Equipe' }).waitFor()
    await page.getByText('Professores: 3 de 4').waitFor()
    await page.getByText('Convite vale até 16/03').waitFor()
    await capture('equipe')
    await page.getByLabel('E-mail').fill('novo.professor@ipeamarelo.edu.br')
    await page.getByRole('button', { name: 'Enviar convite' }).click()
    await page
      .getByRole('alert')
      .getByText('O plano já tem os 4 professores que cabem.', { exact: false })
      .waitFor()
    await page.getByLabel('Função', { exact: true }).selectOption('coordenacao')
    await page.getByRole('button', { name: 'Enviar convite' }).click()
    await page.getByText('Convite enviado para novo.professor@ipeamarelo.edu.br.').waitFor()
    assert.deepEqual(posts.at(-1), {
      path: '/api/escola/equipe/convites',
      body: { email: 'novo.professor@ipeamarelo.edu.br', role: 'coordenacao' },
    })
    await page.getByRole('button', { name: 'Tirar da equipe' }).first().click()
    await page.getByText('Tirar Carla Mendes da equipe agora?').waitFor()
    await capture('equipe-confirmar-saida')
  },
)
