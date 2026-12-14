import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// Real components/styles/fonts; HTTP fixtures do not qualify Auth authority or deployment.
const profileId = '44444444-aaaa-4444-8444-444444444444',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  details = {
    profileId,
    detailsVersion: 3,
    guardianAuthorizationVersion: 2,
    fullName: 'Lua de Souza',
    publicNickname: 'Lua',
    birthDate: '2016-04-10',
    avatarUrl: null,
    whatsapp: null,
    identityConfirmed: true,
  },
  text = 'Texto de teste: a câmera nesta finalidade depende de sua decisão explícita.',
  policy = {
    id: '55555555-aaaa-4555-8555-555555555555',
    purpose: 'live_camera',
    contextKind: 'platform',
    policyVersion: '1',
    textVersion: '1',
    textSha256: createHash('sha256').update(text).digest('hex'),
    textBody: text,
  },
  controls = {
    aiChat: true,
    streak: true,
    clube: true,
    ranking: true,
    dailyLimitMinutes: null,
    limitWarning: true,
    liveVoice: true,
    liveChat: true,
  }
let mode = 'canonical',
  releaseControls,
  controlReads = 0,
  consentReads = 0,
  writes = 0
const ageTerms = {
  policyId: '55555555-aaaa-4555-8555-555555555555',
  policyVersion: 'synthetic-v1',
  methodRef: '77777777-aaaa-4777-8777-777777777777',
  bodySha256: 'a'.repeat(64),
  rationale:
    'Política sintética: nascimento declarado para a finalidade educativa; sem verificação suficiente.',
}
let ageRecorded = false,
  ageWrites = 0

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/parent-profile-details-browser.tsx',
    artifacts: 'cadastro-parental-a7',
    sessionId,
    async api(request, url, send) {
      if (url.pathname === `/api/familia/children/${profileId}/declaracao-etaria`) {
        assert.equal(request.headers['x-sz-session'], sessionId)
        if (request.method === 'GET')
          return send({
            profileId,
            label: 'Lua',
            birthDate: details.birthDate,
            profileAgeVersion: 3,
            guardianAuthorizationVersion: 2,
            status: ageRecorded
              ? { state: 'not_required', basis: 'restricted_education' }
              : { state: 'declaration_available', terms: ageTerms },
          })
        assert.equal(request.method, 'POST')
        let raw = ''
        for await (const chunk of request) raw += chunk
        const body = JSON.parse(raw)
        assert.deepEqual(Object.keys(body).sort(), [
          'declaration',
          'expectedGuardianVersion',
          'expectedProfileAgeVersion',
          'requestId',
        ])
        assert.equal(body.expectedProfileAgeVersion, 3)
        assert.equal(body.expectedGuardianVersion, 2)
        assert.deepEqual(body.declaration, {
          policyId: ageTerms.policyId,
          policyVersion: ageTerms.policyVersion,
          methodRef: ageTerms.methodRef,
          reviewedBodySha256: ageTerms.bodySha256,
          confirmation: 'i_declare_birth_date_for_this_child',
        })
        ageRecorded = true
        ageWrites++
        return send({
          requestId: body.requestId,
          profileId,
          profileAgeVersion: 3,
          assessmentId: '88888888-aaaa-4888-8888-888888888888',
          recordedAt: '2026-12-02T12:00:00.000Z',
        })
      }
      if (request.method !== 'GET') {
        writes += 1
        return send({ error: { code: 'UNEXPECTED_WRITE' } }, 500)
      }
      if (url.pathname.endsWith('/cadastro')) {
        if (mode === 'legacy') return send({ kind: 'legacy_profile', profileId })
        if (mode === 'known404')
          return send(
            { error: { code: 'PROFILE_NOT_FOUND', message: 'Cadastro indisponível.' } },
            404,
          )
        if (mode === 'unknown404') return send({ error: { code: 'NOT_FOUND' } }, 404)
        return send(details)
      }
      if (url.pathname.endsWith('/controls')) {
        controlReads += 1
        if (controlReads > 1) return send({ controls })
        return await new Promise((resolve) => {
          releaseControls = () => {
            send({ controls })
            resolve()
          }
        })
      }
      if (url.pathname.endsWith('/usage')) return send({}, 503)
      if (url.pathname.endsWith('/consents')) {
        consentReads += 1
        assert.equal(url.searchParams.get('purpose'), 'live_camera')
        return send({
          selection: { profileId, purpose: 'live_camera', context: { kind: 'platform' } },
          policy,
          ownDecision: null,
          effective: { state: 'pending', reason: 'missing_consent' },
          custody: 'family_account',
          blockedByGeneralDecision: false,
          reauthenticationRequired: false,
          canAllow: true,
        })
      }
      return send({ error: { code: 'NOT_FOUND' } }, 404)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    const capture = async (name) => {
      await page.screenshot({ path: join(artifacts, name), fullPage: true, animations: 'disabled' })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
    }
    await page.goto(origin)
    await page.getByLabel('Nome completo da criança', { exact: true }).waitFor()
    const ageButton = page.getByRole('button', { name: 'Registrar declaração', exact: true })
    await ageButton.waitFor()
    assert.equal(await ageButton.isDisabled(), true)
    assert.equal(
      await page.getByLabel('Nome completo da criança', { exact: true }).inputValue(),
      details.fullName,
    )
    assert.equal(await page.getByRole('checkbox', { name: /Perfil público/ }).count(), 0)
    assert.equal(
      await page.getByRole('button', { name: 'Arquivar perfil', exact: true }).count(),
      0,
    )
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      await assertFonts()
      await capture(`cadastro-${width}.png`)
    }
    await page.getByRole('checkbox', { name: /Confirmo que a data de nascimento exibida/ }).check()
    await ageButton.click()
    await page.getByText(/Declaração registrada/).waitFor()
    await page.getByText(/A idade permanece sem verificação suficiente/).waitFor()
    assert.equal(ageWrites, 1)
    await capture('declaracao-registrada-320.png')
    await page.getByLabel('Data de nascimento da criança', { exact: true }).fill('2016-04-11')
    await page.getByText(/nova conferência da idade/).waitFor()
    await capture('nascimento-alterado.png')
    for (const refused of ['known404', 'unknown404']) {
      mode = refused
      await page.reload()
      await page.getByRole('button', { name: 'Tentar de novo', exact: true }).waitFor()
      assert.equal(await page.locator('form').count(), 0)
      assert.equal(await page.getByRole('checkbox', { name: /Perfil público/ }).count(), 0)
    }
    mode = 'legacy'
    await page.reload()
    await page.getByRole('checkbox', { name: /Perfil público/ }).waitFor()
    await page.getByRole('button', { name: 'Arquivar perfil', exact: true }).waitFor()
    assert.equal(
      await page.getByLabel('Nome completo da criança', { exact: true }).inputValue(),
      'Lua Teste',
    )
    for (const width of [390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      await capture(`cadastro-legado-${width}.png`)
    }
    await page.goto(`${origin}/?view=limits`)
    await page.getByText('Abrindo os limites…', { exact: true }).waitFor()
    assert.equal(consentReads, 0)
    await page.getByRole('tab', { name: 'Autorizações', exact: true }).click()
    await page.getByText('Câmera na oficina', { exact: true }).click()
    await page.getByText(text, { exact: true }).waitFor()
    await page.getByRole('checkbox').check()
    assert.equal(consentReads, 1)
    for (const width of [1280, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      const heading = page.getByRole('heading', { name: 'Lua', exact: true })
      assert.ok(
        await heading.evaluate((element) => {
          const line = Number.parseFloat(getComputedStyle(element).lineHeight)
          return element.clientHeight <= Math.ceil(line)
        }),
        `Nome curto quebrado em mais de uma linha em ${width}px`,
      )
      await capture(`autorizacoes-members-pendente-${width}.png`)
    }
    assert.equal(typeof releaseControls, 'function')
    const pendingControls = page.waitForResponse((response) =>
      new URL(response.url()).pathname.endsWith('/controls'),
    )
    releaseControls()
    // A leitura da aba anterior termina depois da decisão ainda não enviada.
    assert.equal((await pendingControls).status(), 200)
    assert.equal(await page.getByRole('switch').count(), 0)
    assert.equal(await page.getByRole('checkbox').isChecked(), true)
    assert.equal(consentReads, 1)
    assert.equal(writes, 0)
    assert.equal(ageWrites, 1)
    await capture('autorizacoes-preservadas.png')
    await page.getByRole('tab', { name: 'Limites', exact: true }).click()
    await page.getByRole('switch', { name: /Deixar Lua conversar com o Zappy/ }).waitFor()
    assert.equal(controlReads, 2)
    assert.equal(writes, 0)
  },
)
