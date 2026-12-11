import assert from 'node:assert/strict'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Componentes e transporte do produto; a borda é sintética e não move nenhum perfil real.
const runId = '77777777-aaaa-4777-8777-777777777777',
  sourceId = '44444444-aaaa-4444-8444-444444444444',
  targetId = '55555555-aaaa-4555-8555-555555555555',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  choiceKey = 'members:lesson:aula-1',
  commands = [],
  readHeld = Promise.withResolvers()
let reads = 0,
  authenticated = false,
  lostReply = true,
  approved = false,
  holdRead = false,
  releaseRead

function view() {
  const now = new Date().toISOString()
  return {
    runId,
    origin: 'school_ticket',
    state: 'preview',
    source: { profileId: sourceId, name: 'Lua na escola' },
    target: { profileId: targetId, name: 'Lua' },
    institutionName: 'Escola Ipê Amarelo',
    preview: {
      peers: [
        {
          peer: 'members',
          runId,
          pair: { sourceProfileId: sourceId, targetProfileId: targetId },
          moves: { lesson_completions: 3 },
          kept: {},
          items: [
            {
              key: choiceKey,
              kind: 'lesson',
              label: 'A luz do farol',
              school: { at: null, summary: 'Concluída' },
              family: { at: null, summary: 'Começada' },
            },
          ],
          inventoryHash: 'a'.repeat(64),
          previewedAt: now,
        },
      ],
      previewHash: 'b'.repeat(64),
      expiresAt: new Date(Date.now() + 1800000).toISOString(),
    },
    consent: {
      required: 3,
      confirmed: approved ? 2 : 1,
      canConfirm: !approved,
      choices: { [choiceKey]: 'family' },
    },
    steps: ['auth_fence', 'members', 'hub', 'auth_link', 'institutions'].map((step) => ({
      step,
      state: 'pending',
    })),
    reason: null,
    createdAt: now,
    consentedAt: null,
    finishedAt: null,
  }
}

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/profile-merge-browser.tsx',
    artifacts: 'juncao-concordancia-f17',
    sessionId,
    async api(request, url, send) {
      assert.equal(request.headers['x-sz-session'], sessionId)
      if (request.method === 'GET') {
        if (url.pathname.endsWith('/juncao')) {
          assert.ok(
            [
              `/api/familia/children/${targetId}/juncao`,
              `/api/familia/children/${sourceId}/juncao`,
            ].includes(url.pathname),
          )
          const current = view()
          return send({
            candidates: [
              {
                origin: current.origin,
                source: current.source,
                target: current.target,
                institutionName: current.institutionName,
                runId,
                state: current.state,
              },
            ],
          })
        }
        assert.equal(url.pathname, `/api/familia/juncoes/${runId}`)
        reads++
        if (holdRead)
          return await new Promise((done) => {
            releaseRead = () => {
              send({ merge: view() })
              done()
            }
            readHeld.resolve()
          })
        return send({ merge: view() })
      }
      assert.equal(request.method, 'POST')
      let raw = ''
      for await (const chunk of request) raw += chunk
      const command = JSON.parse(raw)
      if (url.pathname === '/api/familia/confirmar') {
        assert.deepEqual(command, { password: 'senha-sintetica-da-prova' })
        authenticated = true
        return send({ ok: true })
      }
      assert.equal(url.pathname, `/api/familia/juncoes/${runId}/confirmar`)
      assert.deepEqual(command, {
        previewHash: 'b'.repeat(64),
        choices: { [choiceKey]: 'family' },
        acknowledged: true,
      })
      commands.push(command)
      if (!authenticated)
        return send(
          { error: { code: 'PARENT_REAUTH_REQUIRED', message: 'Confirme seu acesso.' } },
          403,
        )
      approved = true
      if (lostReply) {
        lostReply = false
        return send(
          { error: { code: 'UNAVAILABLE', message: 'Resposta indisponível. Confira novamente.' } },
          503,
        )
      }
      return send({ merge: view() })
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(origin)
    await page.getByRole('button', { name: 'Ver a junção' }).click()
    const confirm = page.getByRole('button', { name: 'Confirmar minha concordância' }),
      choice = page.getByLabel(/A de casa/)
    await confirm.waitFor()
    assert.equal(await confirm.isDisabled(), true)
    assert.equal(await choice.isChecked(), true)
    assert.equal(await choice.isDisabled(), true)
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 })
      await assertFonts()
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      for (const control of await page.getByRole('button').all()) {
        const bounds = await control.boundingBox()
        assert.ok(bounds && bounds.x >= 0 && bounds.x + bounds.width <= width)
      }
      await page.screenshot({
        path: join(artifacts, `concordancia-${width}.png`),
        fullPage: true,
        animations: 'disabled',
      })
    }
    await page.getByRole('checkbox').check()
    await confirm.click()
    await page.getByRole('heading', { name: 'Confirme que é você' }).waitFor()
    await page.getByLabel('Sua senha', { exact: true }).fill('senha-sintetica-da-prova')
    await page.getByRole('button', { name: 'Confirmar e continuar' }).click()
    await confirm.waitFor()
    assert.equal(commands.length, 1, 'reautenticação não é consentimento')
    assert.equal(await page.getByRole('checkbox').isChecked(), false)
    assert.equal(await confirm.isDisabled(), true)
    await page.getByRole('checkbox').check()
    await confirm.click()
    await page.getByText('Resposta indisponível. Confira novamente.', { exact: true }).waitFor()
    assert.equal(await choice.isDisabled(), true)
    await confirm.click()
    await page.getByText('Você já confirmou esta junção.', { exact: true }).waitFor()
    assert.equal(commands.length, 3)
    assert.deepEqual(commands[0], commands[2])
    assert.equal(await confirm.count(), 0)
    assert.equal(await page.getByText('Juntando os perfis.', { exact: true }).count(), 0)
    const previousReads = reads
    await page.waitForTimeout(2200) // ultrapassa o intervalo do antigo polling de espera
    assert.equal(reads, previousReads)
    await page.getByRole('button', { name: 'Conferir confirmações' }).click()
    await page.getByRole('button', { name: 'Conferir confirmações', disabled: false }).waitFor()
    assert.equal(reads, previousReads + 1)
    await page.screenshot({
      path: join(artifacts, 'aguardando-320.png'),
      fullPage: true,
      animations: 'disabled',
    })

    // O responsável afetado do perfil de origem também encontra o mesmo pedido.
    await page.goto(`${origin}/?source=1`)
    await page.getByRole('button', { name: 'Ver a junção' }).click()
    await page.getByText('Você já confirmou esta junção.', { exact: true }).waitFor()
    holdRead = true
    await page.getByRole('button', { name: 'Conferir confirmações' }).click()
    await readHeld.promise
    await page.evaluate(() => window.dispatchEvent(new Event('sz:session-changed')))
    await page
      .getByText('A sessão mudou. Reabra esta página na sua própria conta para continuar.', {
        exact: true,
      })
      .waitFor()
    assert.equal(typeof releaseRead, 'function')
    releaseRead()
    assert.equal(await page.getByText(/Escola Ipê Amarelo/).count(), 0)
    assert.equal(await page.getByRole('button').count(), 0)
    await page.screenshot({
      path: join(artifacts, 'sessao-encerrada-320.png'),
      fullPage: true,
      animations: 'disabled',
    })
  },
)
