import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// P6 Em sala (A3): a aula aberta no 6º ano com a turma agora, o interruptor do Zappy e encerrar;
// sem aula, começar com a duração, a atividade e o Zappy.
const posts = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/em-sala-browser.tsx',
    artifacts: 'p6-em-sala',
    async api(request, url, send) {
      posts.push({ method: request.method, path: url.pathname, body: await bodyOf(request) })
      if (url.pathname.startsWith('/api/escola/aulas/')) return send({ session: {} })
      if (url.pathname.endsWith('/aula')) return send({ session: {} }, 201)
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Em sala · 6º A' }).waitFor()
    await page.getByText('Terça, 9 de março · 15h às 15h50', { exact: false }).waitFor()
    await page.getByText('Theo Almeida Costa').waitFor()
    await capture('em-sala')
    const zappy = page.getByRole('switch')
    assert.equal(await zappy.getAttribute('aria-checked'), 'false')
    await zappy.click()
    await page.getByText('Conversa com o Zappy: ligada').waitFor()
    assert.deepEqual(posts.at(-1), {
      method: 'PATCH',
      path: '/api/escola/aulas/eeeeeeee-eeee-4eee-8eee-000000000001',
      body: { zappyWindow: true },
    })
    await page.getByRole('button', { name: 'Encerrar a aula' }).click()
    await page.getByRole('button', { name: 'Sim, encerrar a aula' }).click()
    await page.waitForFunction(() => (window.__escolaRefreshes ?? 0) > 1)
    assert.equal(
      posts.at(-1).path,
      '/api/escola/aulas/eeeeeeee-eeee-4eee-8eee-000000000001/encerrar',
    )
    await page.goto(`${origin}/?sem-aula=1`)
    await page.getByRole('heading', { name: 'Começar a aula' }).waitFor()
    await page.getByLabel('Duração').selectOption('45')
    await page
      .getByRole('checkbox', { name: 'Ligar a conversa com o Zappy desde o começo' })
      .check()
    await capture('em-sala-comecar')
    await page.getByRole('button', { name: 'Começar a aula' }).click()
    await page.waitForFunction(() => (window.__escolaRefreshes ?? 0) > 0)
    assert.deepEqual(posts.at(-1), {
      method: 'POST',
      path: '/api/escola/turmas/44444444-4444-4444-8444-000000000004/aula',
      body: {
        durationMinutes: 45,
        assignmentId: 'aaaaaaaa-aaaa-4aaa-8aaa-000000000012',
        zappyWindow: true,
      },
    })
  },
)
