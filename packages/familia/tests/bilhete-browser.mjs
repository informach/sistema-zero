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
} from './fixtures/school-family-data.mjs'

// Lote F, telas F1 a F3 do canvas: o bilhete da escola com o código do QR (depois de `#`, que não
// vai ao servidor), a conferência, o perfil que segue, o "entre de novo" sem perder o que foi
// digitado e o pronto com o que a escola vê e os combinados. Capturas a 1440 e 390 px.
const posts = []
let redeems = 0

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/bilhete-browser.tsx',
    artifacts: 'familia-escola-bilhete',
    sessionId: SESSION,
    async api(request, url, send) {
      if (request.method === 'POST' && url.pathname === '/api/familia/bilhete/conferir') {
        const body = await bodyOf(request)
        posts.push({ path: url.pathname, body, session: request.headers['x-sz-session'] })
        if (body.birthDate !== '2016-03-14')
          return send({ error: { code: 'SCHOOL_TICKET_INVALID' } }, 403)
        return send({
          status: 'ok',
          student: {
            name: 'Theo Almeida Costa',
            className: '5º ano B',
            institutionName: 'Escola Ipê Amarelo',
          },
          expiresAt: '2027-04-02T15:00:00.000Z',
        })
      }
      if (request.method === 'POST' && url.pathname === '/api/familia/bilhete/resgatar') {
        posts.push({ path: url.pathname, body: await bodyOf(request) })
        redeems += 1
        if (redeems === 1)
          return send({ error: { code: 'PARENT_REAUTH_REQUIRED', message: 'Entre de novo.' } }, 403)
        return send({ mode: 'link_existing', profileId: THEO, schoolSynced: true })
      }
      if (request.method === 'POST' && url.pathname === '/api/familia/confirmar')
        return send({ ok: true })
      if (url.pathname === `/api/familia/children/${THEO}/controls`) {
        if (request.method === 'PUT')
          return send({ controls: { ...controls, ...(await bodyOf(request)) } })
        return send({ controls, school: schoolSeat })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1440, height: 908 })
    await page.goto(`${origin}/bilhete#codigo=T4HX9RZ2`)
    await page.getByRole('heading', { name: 'Bilhete da escola' }).waitFor()
    await assertFonts()
    await page.waitForFunction(
      () => document.querySelector('#bilhete-codigo')?.value === 'T4HX9RZ2',
    )
    assert.equal(new URL(page.url()).hash, '', 'o código sai do endereço')
    await page.getByLabel('Data de nascimento da criança').fill('14032016')
    await page.screenshot({ path: join(artifacts, 'f1-bilhete-1440.png'), fullPage: true })

    // Nascimento errado: a recusa em texto, sem mostrar a criança.
    await page.getByLabel('Data de nascimento da criança').fill('15032016')
    await page.getByRole('button', { name: 'Conferir o bilhete' }).click()
    await page
      .getByRole('alert')
      .getByText(/O código e a data de nascimento não conferem/)
      .waitFor()
    assert.equal(await page.getByText('Theo Almeida Costa').count(), 0)

    await page.getByLabel('Data de nascimento da criança').fill('14032016')
    await page.getByRole('button', { name: 'Conferir o bilhete' }).click()
    await page.getByRole('heading', { name: 'Bilhete de Theo Almeida Costa' }).waitFor()
    assert.equal(posts.at(-1).session, SESSION, 'o pedido leva a prova do documento')
    assert.equal(await page.getByRole('radio', { name: /Raio Azul/ }).isChecked(), true)
    await page.screenshot({ path: join(artifacts, 'f2-perfil-1440.png'), fullPage: true })

    await page.getByRole('button', { name: 'Continuar com Raio Azul' }).click()
    await page.getByRole('heading', { name: 'Confirme que é você' }).waitFor()
    await page.getByLabel('Sua senha').fill('senha-forte-123')
    await page.getByRole('button', { name: 'Confirmar e continuar' }).click()
    await page.getByRole('heading', { name: 'Pronto: Theo está na escola' }).waitFor()
    const redeemed = posts.filter((p) => p.path === '/api/familia/bilhete/resgatar')
    assert.deepEqual(redeemed.at(-1).body, {
      code: 'T4HX-9RZ2',
      birthDate: '2016-03-14',
      mode: 'link_existing',
      profileId: THEO,
    })
    await page.getByText('Desligada pela escola', { exact: true }).waitFor()
    await page.screenshot({ path: join(artifacts, 'f3-pronto-1440.png'), fullPage: true })

    // O "Feita antes" liga só com a família tocando.
    const share = page.getByRole('switch')
    assert.equal(await share.isChecked(), false)
    await share.check()
    await page.getByText(/a escola vai saber das aulas dos cursos/).waitFor()

    await page.setViewportSize({ width: 390, height: 844 })
    await assertNoSideScroll(page, assert, 'pronto')
    await page.screenshot({ path: join(artifacts, 'f3-pronto-390.png'), fullPage: true })
    await page.getByRole('button', { name: 'Fazer outro bilhete' }).click()
    await page.getByRole('heading', { name: 'Bilhete da escola' }).waitFor()
    await assertNoSideScroll(page, assert, 'bilhete')
    await page.screenshot({ path: join(artifacts, 'f1-bilhete-390.png'), fullPage: true })
  },
)
console.log('Bilhete da escola: código do QR, conferência, perfil, entrar de novo e pronto.')
