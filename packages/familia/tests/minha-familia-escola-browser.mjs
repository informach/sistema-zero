import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import {
  assertNoSideScroll,
  controls,
  SESSION,
  schoolSeat,
  THEO,
  threads,
} from './fixtures/school-family-data.mjs'

// Lote F, tela F4 do canvas, na página da criança da Mesa da família (lote 3): o selo da escola no
// cartão do filho, o filtro "Em casa | Na escola" da Semana (links, sem número inventado para a
// escola), os tablets da escola em Limites e aparelhos e a conversa com o Zappy desligada pela
// regra da escola, dita em texto. A página chega lida do servidor: o navegador não pede as chaves.
// Capturas a 1440 e 390 px.
const requests = []
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/minha-familia-escola-browser.tsx',
    artifacts: 'familia-escola-minha-familia',
    sessionId: SESSION,
    async api(request, url, send) {
      requests.push(`${request.method} ${url.pathname}`)
      if (url.pathname === `/api/familia/children/${THEO}/escola/recados`) return send({ threads })
      if (url.pathname === `/api/familia/children/${THEO}/controls`)
        return send({ controls, school: schoolSeat })
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    const base = `${origin}/minha-familia/crianca/${THEO}`
    await page.setViewportSize({ width: 1440, height: 1400 })
    await page.goto(base)
    await page.getByText('Escola Ipê Amarelo · 5º ano B', { exact: true }).waitFor()
    await assertFonts()
    await page.getByText(/junta o que Theo faz em casa e as aulas feitas no tablet/).waitFor()
    const filtro = page.getByRole('navigation', { name: 'Onde Theo praticou' })
    assert.equal(
      await filtro.getByRole('link', { name: 'Em casa' }).getAttribute('aria-current'),
      'page',
    )
    assert.equal(
      await filtro.getByRole('link', { name: 'Na escola' }).getAttribute('href'),
      `/minha-familia/crianca/${THEO}?onde=escola`,
    )
    // Revisão do C3: com o filtro em casa, a semana que existe continua na tela.
    await page.getByRole('heading', { name: 'O que contou nas aulas' }).waitFor()
    await page.screenshot({ path: join(artifacts, 'f4-minha-familia-1440.png'), fullPage: true })

    await page.goto(`${base}?onde=escola`)
    await page.getByRole('heading', { name: 'Theo na escola' }).waitFor()
    assert.equal(
      await filtro.getByRole('link', { name: 'Na escola' }).getAttribute('aria-current'),
      'page',
    )
    await page.screenshot({ path: join(artifacts, 'f4-na-escola-1440.png'), fullPage: true })

    // A parte da escola lê os combinados dela (as chaves): daqui em diante, nada de leitura.
    requests.length = 0
    await page.goto(`${base}?aba=limites`)
    await page.getByText('Tablets da escola', { exact: true }).waitFor()
    await page.getByText('A escola decide', { exact: true }).waitFor()
    await page.getByText('Desligada pela escola', { exact: true }).waitFor()
    await page.getByText(/Na faixa de Theo, a regra da escola deixa a conversa/).waitFor()
    await page
      .getByText('Você pode desligar mais coisas, nunca ligar o que a escola desligou.')
      .waitFor()
    await page.screenshot({ path: join(artifacts, 'f4-limites-1440.png'), fullPage: true })
    assert.equal(
      requests.some((request) => /\/controls$|\/usage$|\/grants/.test(request)),
      false,
    )

    await page.setViewportSize({ width: 390, height: 844 })
    await assertNoSideScroll(page, assert, 'Limites com a escola')
    await page.screenshot({ path: join(artifacts, 'f4-limites-390.png'), fullPage: true })
    await page.goto(base)
    await page.getByRole('heading', { name: 'O que contou nas aulas' }).waitFor()
    await assertNoSideScroll(page, assert, 'Semana com a escola')
    await page.screenshot({ path: join(artifacts, 'f4-minha-familia-390.png'), fullPage: true })
  },
)
console.log('Minha família com a escola: selo, filtro, tablets da escola e Zappy pela escola.')
