import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'
import {
  assertNoSideScroll,
  bodyOf,
  controls,
  SESSION,
  schoolSeat,
  THEO,
  threads,
} from './fixtures/school-family-data.mjs'

// Lote F, tela F5 do canvas: a aba Escola do filho. As atividades em texto (aberta, encerrada), os
// recados da professora só para ler (nenhum campo para escrever), os combinados (o "Feita antes" e
// o Zappy desligado pela regra da escola), o que a escola vê e não vê e o que acontece se ele sair.
// Capturas a 1440 e 390 px.
const puts = []

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/escola-do-filho-browser.tsx',
    artifacts: 'familia-escola-aba',
    sessionId: SESSION,
    async api(request, url, send) {
      if (url.pathname === `/api/familia/children/${THEO}/escola/recados`) return send({ threads })
      if (url.pathname === `/api/familia/children/${THEO}/controls`) {
        if (request.method === 'PUT') {
          const body = await bodyOf(request)
          puts.push({ body, session: request.headers['x-sz-session'] })
          return send({ controls: { ...controls, ...body } })
        }
        return send({ controls, school: schoolSeat })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 1030 })
    await page.goto(`${origin}/minha-familia/crianca/${THEO}?aba=escola`)
    await page.getByRole('heading', { name: 'Theo na escola' }).waitFor()
    await assertFonts()
    await page.getByText(/Escola Ipê Amarelo · 5º ano B · professora Paula/).waitFor()
    await page.getByText('Até 16/03 · pode continuar em casa').waitFor()
    await page.getByText('Encerrada em 27/02').waitFor()
    await page.getByText(/não apaga quando eu começo de novo/).waitFor()
    await page.getByText('Desligada pela escola', { exact: true }).waitFor()
    assert.equal(await page.getByText('Só leitura').count(), 1)
    assert.equal(await page.getByRole('textbox').count(), 0, 'a família só lê os recados')
    await page.screenshot({ path: join(artifacts, 'f5-escola-1440.png'), fullPage: true })

    await page.getByRole('switch').check()
    await page.getByText(/a escola vai saber das aulas dos cursos/).waitFor()
    assert.deepEqual(puts, [
      { body: { shareJourneyCompletionsWithSchool: true }, session: SESSION },
    ])

    await page.setViewportSize({ width: 390, height: 844 })
    await assertNoSideScroll(page, assert, 'aba Escola')
    await page.screenshot({ path: join(artifacts, 'f5-escola-390.png'), fullPage: true })
  },
)
console.log('Aba Escola: atividades, recados só para ler, combinados e o que a escola vê.')
