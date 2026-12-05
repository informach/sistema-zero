import assert from 'node:assert/strict'
import { bodyOf, runEscolaScreenBrowser } from './fixtures/escola-component-browser.mjs'

// G11 Tablets da escola: a lista, o código de 10 minutos e desligar com confirmação.
const posts = []
await runEscolaScreenBrowser(
  {
    entry: 'tests/fixtures/tablets-browser.tsx',
    artifacts: 'g11-tablets',
    async api(request, url, send) {
      posts.push({ path: url.pathname, body: await bodyOf(request) })
      if (url.pathname === '/api/escola/tablets/codigo')
        return send({ code: 'ES48213', expiresAt: '2027-03-10T13:10:00.000Z' }, 201)
      if (url.pathname.endsWith('/desligar')) return send({ revoked: true })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, capture }) => {
    await page.getByRole('heading', { name: 'Tablets da escola' }).waitFor()
    await page.getByText('Sem uso há 12 dias').waitFor()
    await page.getByText('Desligado em 01/03').waitFor()
    await capture('tablets')
    await page.getByLabel('Nome do tablet').fill('Tablet 13')
    await page.getByLabel('Onde fica').fill('Sala de informática')
    await page.getByRole('button', { name: 'Gerar o código' }).click()
    await page.getByText('ES4-8213').waitFor()
    assert.deepEqual(posts.at(-1), {
      path: '/api/escola/tablets/codigo',
      body: { label: 'Tablet 13', location: 'Sala de informática' },
    })
    await capture('tablets-codigo')
    await page.getByRole('button', { name: 'Desligar' }).first().click()
    await page.getByText('Desligar Tablet 01?').waitFor()
    await page.getByRole('button', { name: 'Sim, desligar' }).click()
    await page.waitForFunction(() => (window.__escolaRefreshes ?? 0) > 0)
    await page.goto(`${origin}/?vazio=1`)
    await page.getByText('Nenhum tablet preparado ainda').waitFor()
  },
)
