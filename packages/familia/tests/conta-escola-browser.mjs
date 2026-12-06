import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { assertNoSideScroll, LIA, SESSION, SOFIA, THEO } from './fixtures/school-family-data.mjs'

// Lote D1, tela F6 do canvas, no Família: "De onde vem o acesso de cada filho" e "Se algo mudar" em
// Conta › Compras, com as peças reais da tela no navegador. A vaga da escola é do perfil (o selo
// "Escola" no Theo e na Lia, nunca na Sofia), o link das vagas da família só para quem pode abrir a
// página (a Lia é acompanhada sem essa permissão), "As duas fontes somam" não aparece e "Se algo
// mudar" diz quem segue com a escola. O fixture não monta a página: a leitura das vagas no servidor é
// provada em `compras-escola.fixture.tsx` (bun test). Capturas a 1440 e 390 px.
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/conta-escola-browser.tsx',
    artifacts: 'familia-escola-conta',
    sessionId: SESSION,
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/conta/compras`)
    await page.getByRole('heading', { name: 'De onde vem o acesso de cada filho' }).waitFor()
    await assertFonts()
    const theo = page.locator(`li[data-child="${THEO}"]`)
    const sofia = page.locator(`li[data-child="${SOFIA}"]`)
    const lia = page.locator(`li[data-child="${LIA}"]`)
    await theo.getByText('A escola paga a vaga de Theo nas atividades da escola.').waitFor()
    await theo.getByText('Escola', { exact: true }).waitFor()
    await lia.getByText('A escola paga a vaga de Lia nas atividades da escola.').waitFor()
    assert.equal(await sofia.getByText('Escola', { exact: true }).count(), 0, 'a vaga é do perfil')
    assert.equal(await sofia.getByText(/A escola paga/).count(), 0)
    assert.equal(
      await sofia
        .getByRole('link', { name: 'Ver as vagas da família de Sofia' })
        .getAttribute('href'),
      `/minha-familia/crianca/${SOFIA}/acessos`,
    )
    assert.equal(await lia.getByRole('link').count(), 0, 'sem o link que a guarda não abre')
    await page.getByRole('heading', { name: 'Se algo mudar' }).waitFor()
    await page.getByText(/Se a escola deixar de pagar, a sua assinatura continua igual\./).waitFor()
    await page.getByText(/Theo e Lia continuam com as atividades da escola na escola\./).waitFor()
    await page.getByText('A escola nunca cobra nada da família.').waitFor()
    assert.equal(
      await page.getByText(/As duas fontes somam/).count(),
      0,
      'a vaga da família de cada filho não foi lida',
    )
    await page.screenshot({ path: join(artifacts, 'f6-conta-1440.png'), fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await assertNoSideScroll(page, assert, 'Conta › Compras com a escola')
    await page.screenshot({ path: join(artifacts, 'f6-conta-390.png'), fullPage: true })
  },
)
console.log('Conta › Compras: a fonte Escola por perfil e o "Se algo mudar" com a escola.')
