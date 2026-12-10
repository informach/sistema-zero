import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { assertNoSideScroll, SESSION, THEO, threads } from './fixtures/school-family-data.mjs'

// Lote F, tela F7 do canvas: o Início da família que só tem o acesso da escola. A semana do filho na
// escola (a atividade aberta, o que praticou, o recado da professora), o que ele tem pela escola e o
// cartão comum do Sistema Zero Família, que não usa nada do que a escola sabe. Capturas a 1440 e
// 390 px.
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/familia-so-escola-browser.tsx',
    artifacts: 'familia-escola-so-escola',
    sessionId: SESSION,
    async api(_request, url, send) {
      if (url.pathname === `/api/familia/children/${THEO}/escola/recados`) return send({ threads })
      if (url.pathname === '/api/familia/children-stats') return send({ children: [] })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 908 })
    await page.goto(`${origin}/`)
    await page.getByRole('heading', { name: 'Olá, Joana' }).waitFor()
    await assertFonts()
    await page.getByText('Que bom te ver. Olha como foi a semana de Bruno na escola.').waitFor()
    await page.getByRole('heading', { name: 'A semana de Bruno' }).waitFor()
    await page.getByText('A Chave do Farol · aula 3: A luz do farol').waitFor()
    await page.getByText(/O que o jogo precisa esquecer quando recomeça/).waitFor()
    const card = page.locator('section', {
      has: page.getByRole('heading', { name: 'Sistema Zero Família' }),
    })
    const text = await card.innerText()
    assert.equal(text.includes('Bruno') || text.includes('Ipê'), false, 'o cartão é o comum')
    assert.equal(await page.getByText(/Seus cursos|compra for confirmada/).count(), 0)
    await page.screenshot({ path: join(artifacts, 'f7-so-escola-1440.png'), fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await assertNoSideScroll(page, assert, 'Início só com a escola')
    await page.screenshot({ path: join(artifacts, 'f7-so-escola-390.png'), fullPage: true })
  },
)
console.log('Início da família só com a escola: a semana na escola e o cartão comum.')
