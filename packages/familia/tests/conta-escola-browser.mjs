import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import { assertNoSideScroll, SESSION, SOFIA, THEO } from './fixtures/school-family-data.mjs'

// Lote D1, tela F6 do canvas, no Família: "De onde vem o acesso de cada filho" e "Se algo mudar" em
// Conta › Compras. A vaga da escola é do perfil (o selo "Escola" só no Theo), as duas fontes somam
// com o plano da família ativo e a escola nunca cobra da família. A vaga é lida pelo servidor da
// página no Members: o navegador não faz nenhum pedido. Capturas a 1440 e 390 px.
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/conta-escola-browser.tsx',
    artifacts: 'familia-escola-conta',
    sessionId: SESSION,
    async api(_request, _url, send) {
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, requests, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`${origin}/conta/compras`)
    await page.getByRole('heading', { name: 'De onde vem o acesso de cada filho' }).waitFor()
    await assertFonts()
    const theo = page.locator(`li[data-child="${THEO}"]`)
    const sofia = page.locator(`li[data-child="${SOFIA}"]`)
    await theo.getByText('A escola paga a vaga de Theo nas atividades da escola.').waitFor()
    await theo.getByText('Escola', { exact: true }).waitFor()
    assert.equal(await sofia.getByText('Escola', { exact: true }).count(), 0, 'a vaga é do perfil')
    assert.equal(await sofia.getByText(/A escola paga/).count(), 0)
    assert.equal(
      await sofia
        .getByRole('link', { name: 'Ver as vagas da família de Sofia' })
        .getAttribute('href'),
      `/minha-familia/crianca/${SOFIA}/acessos`,
    )
    await page
      .getByText('As duas fontes somam, sem cobrar duas vezes nem duplicar o que o filho fez.')
      .waitFor()
    await page.getByRole('heading', { name: 'Se algo mudar' }).waitFor()
    await page.getByText(/Se a escola deixar de pagar, a sua assinatura continua igual\./).waitFor()
    await page.getByText(/os filhos continuam com as atividades da escola na escola\./).waitFor()
    await page.getByText('A escola nunca cobra nada da família.').waitFor()
    assert.deepEqual(
      requests.filter((url) => url.startsWith('/api/')),
      [],
      'a vaga não é pedida pelo navegador',
    )
    await page.screenshot({ path: join(artifacts, 'f6-conta-1440.png'), fullPage: true })

    await page.setViewportSize({ width: 390, height: 844 })
    await assertNoSideScroll(page, assert, 'Conta › Compras com a escola')
    await page.screenshot({ path: join(artifacts, 'f6-conta-390.png'), fullPage: true })
  },
)
console.log('Conta › Compras: a fonte Escola por perfil e o "Se algo mudar" com a escola.')
