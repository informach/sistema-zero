import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import {
  assertNoSideScroll,
  controls,
  SESSION,
  schoolSeat,
  THEO,
} from './fixtures/school-family-data.mjs'

// Lote F, tela F4 do canvas: Minha família com a escola. O selo da escola no cartão do filho, o
// filtro Em casa e Na escola (sem número inventado para a escola), os tablets da escola em Aparelhos
// e, em Limites, a conversa com o Zappy desligada pela regra da escola, dita em texto. Capturas a
// 1440 e 390 px.
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/minha-familia-escola-browser.tsx',
    artifacts: 'familia-escola-minha-familia',
    sessionId: SESSION,
    async api(_request, url, send) {
      if (url.pathname === `/api/familia/children/${THEO}/controls`)
        return send({ controls, school: schoolSeat })
      if (url.pathname === `/api/familia/children/${THEO}/usage`)
        return send({ usage: { todaySeconds: 1500, weekSeconds: 9000, activeDays: 4 } })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 1400 })
    await page.goto(`${origin}/minha-familia/crianca/${THEO}`)
    await page.getByText('Escola Ipê Amarelo · 5º ano B', { exact: true }).waitFor()
    await assertFonts()
    await page.getByText(/junta o que Theo faz em casa e as aulas feitas no tablet/).waitFor()
    await page.getByText('Tablets da escola', { exact: true }).waitFor()
    await page.getByText('Da escola', { exact: true }).waitFor()
    await page.getByText('Desligada pela escola', { exact: true }).waitFor()
    await page.getByText(/Na faixa de Theo, a regra da escola deixa a conversa/).waitFor()
    await page
      .getByText('Você pode desligar mais coisas, nunca ligar o que a escola desligou.')
      .waitFor()
    await page.screenshot({ path: join(artifacts, 'f4-minha-familia-1440.png'), fullPage: true })

    await page.getByRole('button', { name: 'Na escola' }).click()
    await page.getByText(/no tablet da escola entram no mesmo progresso/).waitFor()
    // Revisão do C3: a opção muda a frase, nunca esconde o progresso que existe.
    assert.equal(await page.getByText('Habilidades de Theo neste mês').count(), 1)
    await page.getByRole('button', { name: 'Em casa' }).click()
    await page.getByText(/O progresso abaixo junta o que Theo faz em casa/).waitFor()
    assert.equal(await page.getByText('Habilidades de Theo neste mês').count(), 1)

    await page.setViewportSize({ width: 390, height: 844 })
    await assertNoSideScroll(page, assert, 'Minha família')
    await page.screenshot({ path: join(artifacts, 'f4-minha-familia-390.png'), fullPage: true })
  },
)
console.log('Minha família com a escola: selo, filtro, tablets da escola e Zappy pela escola.')
