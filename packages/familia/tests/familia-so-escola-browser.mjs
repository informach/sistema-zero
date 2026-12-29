import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { assertNoSideScroll, SESSION } from './fixtures/school-family-data.mjs'

// Lote F, tela F7 do canvas (Mesa da família, prancha InicioEscola): o Início da família que só tem
// o acesso da escola. O cartão da criança com "Em casa | Na escola", as atividades da escola, o
// recado da professora, o que a escola vê e o pacote da família com o preço do quadro único, que
// não usa nada do que a escola sabe. Capturas a 1440 e 390 px.
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/familia-so-escola-browser.tsx',
    artifacts: 'familia-escola-so-escola',
    sessionId: SESSION,
    async api(_request, _url, send) {
      // O Início da escola chega pronto do servidor: nada é lido no navegador.
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 908 })
    await page.goto(`${origin}/`)
    await page.getByRole('heading', { name: 'Que bom te ver, Joana' }).waitFor()
    await assertFonts()
    await page.getByText('Olha como foi a semana de Bruno na escola.').waitFor()
    const bruno = page.getByRole('article', { name: 'Bruno' })
    await bruno.getByText('A Chave do Farol · aula 3').waitFor()
    await bruno.getByText(/O que o jogo precisa esquecer quando recomeça/).waitFor()
    assert.equal(await bruno.getByText('Na escola').getAttribute('aria-current'), 'true')
    const card = page.locator('section', {
      has: page.getByRole('heading', { name: 'O pacote da família' }),
    })
    const text = await card.innerText()
    assert.equal(text.includes('Bruno') || text.includes('Ipê'), false, 'o cartão é o comum')
    assert.ok(text.includes('R$ 297') && text.includes('R$ 3.190 por 12 meses'), 'o preço real')
    assert.equal(await page.getByText(/Seus cursos|compra for confirmada/).count(), 0)
    await page.screenshot({ path: join(artifacts, 'f7-so-escola-1440.png'), fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await assertNoSideScroll(page, assert, 'Início só com a escola')
    await page.screenshot({ path: join(artifacts, 'f7-so-escola-390.png'), fullPage: true })
  },
)
console.log('Início da família só com a escola: a semana na escola e o cartão comum.')
