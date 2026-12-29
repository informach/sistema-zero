import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// 1.8 (proposta Família): as boas-vindas do adulto, com o CSS e as fontes reais. O apelido é
// conferido antes do envio com a mesma régua do Auth; a resposta "para quem é" é opcional e decide
// o próximo passo. Transporte controlado: a gravação é do Auth (`tests/welcome.test.ts`).
const posts = []
const prefs = []

async function conferirEspacos(page) {
  const [primeiro, segundo, terceiro] = await page
    .locator('form section.sz-card')
    .evaluateAll((cards) =>
      cards.map((card) => {
        const { top, bottom } = card.getBoundingClientRect()
        return { top, bottom }
      }),
    )
  const referencia = segundo.top - primeiro.bottom
  const espaco = terceiro.top - segundo.bottom
  assert(
    referencia > 0 && Math.abs(espaco - referencia) < 1,
    `Os três passos devem ter o mesmo espaçamento. Medidas de ${referencia}px e ${espaco}px.`,
  )
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/welcome-browser.tsx',
    artifacts: 'boas-vindas',
    sessionId: '66666666-aaaa-4666-8666-666666666666',
    async api(request, url, send) {
      if (request.method === 'POST' && url.pathname === '/api/familia/boas-vindas') {
        assert.equal(request.headers['x-sz-viewer'], '22222222-aaaa-4222-8222-222222222222')
        let raw = ''
        for await (const chunk of request) raw += chunk
        const body = JSON.parse(raw)
        posts.push(body)
        if (body.nickname === 'mariana costa')
          return send(
            {
              error: {
                code: 'ADULT_NICKNAME_REFUSED',
                message: 'Escolha um apelido diferente do seu nome completo.',
              },
            },
            400,
          )
        return send({ ok: true, next: '/minha-familia/criancas/nova' })
      }
      // Lote 7: o passo 3 lê as preferências da conta e grava só o que mudou.
      if (url.pathname === '/api/members/preferences') {
        if (request.method === 'GET') return send({ platform: { version: 1 } })
        let raw = ''
        for await (const chunk of request) raw += chunk
        prefs.push(JSON.parse(raw))
        return send({ platform: { version: 1, ...JSON.parse(raw).platform } })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${origin}/boas-vindas`)
    await page.getByRole('heading', { name: 'Boas-vindas!' }).waitFor()
    await assertFonts()
    await conferirEspacos(page)
    await page.screenshot({ path: join(artifacts, 'boas-vindas-1280.png'), fullPage: true })

    // Sem apelido: o erro fica preso ao campo e nada vai ao servidor.
    await page.getByRole('button', { name: 'Começar' }).click()
    const nickname = page.getByLabel('Apelido público')
    assert.equal(await nickname.getAttribute('aria-invalid'), 'true')
    assert.equal(await nickname.evaluate((el) => el === document.activeElement), true)
    assert.equal(posts.length, 0)

    // Nome completo como apelido: a mesma frase do Auth aparece no campo, antes do envio.
    await nickname.fill('mariana costa')
    await page.getByRole('button', { name: 'Começar' }).click()
    await page.getByText('Escolha um apelido diferente do seu nome completo.').waitFor()
    assert.equal(posts.length, 0, 'a régua local já barra o nome completo')

    await nickname.fill('Lua Criadora')
    assert.equal(await nickname.getAttribute('aria-invalid'), null, 'o erro sai ao corrigir')
    await page.getByText('Disponível. É assim que os outros adultos vão ver você.').waitFor()
    // Lote 7, passo 3: "Texto maior" vale na hora (o <html> ganha a marca).
    await page.getByRole('switch', { name: 'Texto maior' }).click()
    assert.equal(await page.evaluate(() => document.documentElement.dataset.szTextoMaior), 'true')
    await page.getByText('Acompanhar uma criança', { exact: true }).click()
    assert.equal(
      await page.getByRole('checkbox', { name: /Acompanhar uma criança/ }).isChecked(),
      true,
    )

    await page.setViewportSize({ width: 390, height: 844 })
    await conferirEspacos(page)
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
      'as boas-vindas não rolam para o lado no celular',
    )
    await page.screenshot({ path: join(artifacts, 'boas-vindas-390.png'), fullPage: true })

    await Promise.all([
      page.waitForURL((url) => url.pathname === '/minha-familia/criancas/nova'),
      page.getByRole('button', { name: 'Começar' }).click(),
    ])
    assert.deepEqual(prefs, [{ platform: { version: 1, largeText: true } }])
    assert.equal(posts.length, 1)
    const [sent] = posts
    assert.equal(sent.nickname, 'Lua Criadora')
    assert.equal(sent.welcomeAudience, 'me_and_child_now')
    // Lote 6: as marcações vão na ordem em que foram marcadas.
    assert.deepEqual(sent.welcomePurposes, ['acompanhar'])
    assert.equal(sent.firstName, 'Mariana')
    assert.equal(sent.expectedVersion, 0)
  },
)
console.log('Boas-vindas: apelido conferido, resposta opcional e próximo passo certo.')
