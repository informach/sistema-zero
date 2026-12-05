import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P8 Trabalho do aluno (A3): o que o aluno fez, a instrução vista e os recados; abrir marca como
// lidos os recados novos do aluno, e o recado da professora vai pelo BFF.
const posts = []
const ATIVIDADE = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000012'
const THEO = 'ffffffff-ffff-4fff-8fff-000000000006'
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/trabalho-browser.tsx',
    artifacts: 'p8-trabalho',
    async api(request, url, send) {
      posts.push({ path: url.pathname, body: await bodyOf(request) })
      if (url.pathname.endsWith('/lidos')) return send({ read: 1 })
      if (url.pathname.includes('/recados/')) return send({ message: {} }, 201)
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, capture }) => {
    await page.getByRole('heading', { name: 'Theo Almeida Costa' }).waitFor()
    await page.getByText('Recados com Theo').waitFor()
    await page.getByText('O aluno viu a versão 1. A de agora é a 2.').waitFor()
    await page.waitForFunction(() => document.querySelectorAll('.escola-msg').length === 2)
    assert.equal(posts[0]?.path, `/api/escola/atividades/${ATIVIDADE}/recados/${THEO}/lidos`)
    await capture('trabalho')
    await page.getByLabel('Seu recado').fill('Falta testar sem a chave. Quando testar, me conta.')
    await page.getByRole('button', { name: 'Enviar recado' }).click()
    await page.getByText('Recado enviado. Ele aparece para o aluno na atividade.').waitFor()
    assert.deepEqual(posts.at(-1), {
      path: `/api/escola/atividades/${ATIVIDADE}/recados/${THEO}`,
      body: { body: 'Falta testar sem a chave. Quando testar, me conta.' },
    })
  },
)
