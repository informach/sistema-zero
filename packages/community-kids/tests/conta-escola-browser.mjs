import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// Lote F, tela F6 do canvas: na Conta dos pais (ainda no Kids, `/pais/conta`), "De onde vem o acesso
// de cada filho" ganha a fonte Escola POR FILHO (a vaga que a escola paga, lida na concessão do
// perfil) e "Se algo mudar" ganha as frases da escola. CSS e fontes reais; dados de mentira (não
// qualifica o Members). Capturas a 1440 e 390 px.
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/conta-escola-browser.tsx',
    artifacts: 'kids-conta-escola',
    sessionId: '33333333-aaaa-4333-8333-333333333333',
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 932 })
    await page.goto(`${origin}/pais/conta`)
    await page.getByRole('heading', { name: 'De onde vem o acesso de cada filho' }).waitFor()
    await assertFonts()
    const cards = page
      .getByRole('region', { name: 'De onde vem o acesso de cada filho' })
      .getByRole('listitem')
    assert.equal(await cards.count(), 2)
    assert.match(await cards.nth(0).innerText(), /A escola paga a vaga de Theo/)
    assert.equal((await cards.nth(1).innerText()).includes('A escola paga'), false)
    await page
      .getByText('As duas fontes somam, sem cobrar duas vezes nem duplicar o que o filho fez.')
      .waitFor()
    await page.getByText(/Se a escola deixar de pagar,/).waitFor()
    await page.getByText(/A escola nunca cobra nada da família/).waitFor()
    await page.screenshot({ path: join(artifacts, 'f6-conta-1440.png'), fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'a Conta não pode rolar para o lado a 390 px',
    )
    await page.screenshot({ path: join(artifacts, 'f6-conta-390.png'), fullPage: true })
  },
)
console.log('Conta dos pais: a fonte Escola por filho e o "Se algo mudar" com a escola.')
