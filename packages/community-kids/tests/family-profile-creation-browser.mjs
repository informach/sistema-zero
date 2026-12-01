import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

// UI real, transporte controlado. Não qualifica Auth, licenças ou implantação.
const familyId = randomUUID(),
  profileId = randomUUID(),
  attemptId = randomUUID(),
  sourceId = randomUUID(),
  sessionId = randomUUID(),
  parentId = randomUUID(),
  sha = 'a'.repeat(64),
  changes = [],
  creations = [],
  staleRequested = Promise.withResolvers(),
  releaseStale = Promise.withResolvers(),
  staleResponded = Promise.withResolvers(),
  admission = (state, version, failureCode = null) => ({
    profileId,
    attemptId,
    version,
    state,
    source: { kind: 'purchase', id: sourceId, version: state === 'admitted' ? 2 : 1 },
    failureCode,
  }),
  sources = (version) => ({
    familyId,
    sources: [
      {
        source: { kind: 'purchase', id: sourceId, version },
        profileCapacity: version === 3 ? 4 : 2,
        allocated: 0,
        endsAt: null,
        resources: [{ kind: 'journey', audience: 'kids' }],
      },
    ],
    page: { limit: 50, nextCursor: null },
  }),
  terms = {
    guardianship: {
      id: randomUUID(),
      policyVersion: 'v1',
      textVersion: 'v1',
      bodySha256: sha,
      textBody:
        'Declaro que sou responsável por esta criança e autorizo sua participação educativa na plataforma.',
      rules: {
        declarationResult: 'accept_scoped_declaration',
        permissions: ['read_progress'],
        validitySeconds: null,
      },
    },
    ageDeclaration: {
      policyId: randomUUID(),
      policyVersion: 'v1',
      methodRef: randomUUID(),
      bodySha256: sha,
      rationale: 'Declaração de nascimento para a participação educativa.',
    },
  }
let sourceReads = 0,
  admissionReads = 0
await runKidsComponentBrowser(
  {
    entry: 'tests/fixtures/family-profile-creation-browser.tsx',
    artifacts: 'criacao-familiar',
    sessionId,
    api: async (request, url, send) => {
      let raw = ''
      for await (const chunk of request) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      if (url.pathname === '/api/profiles') return send({ profiles: [] })
      if (url.pathname === '/api/parents/avatares') return send({ avatars: {} })
      if (url.pathname === '/api/parents/familias')
        return send({
          families: [{ id: familyId, version: 1, state: 'active', principalUserId: parentId }],
        })
      if (url.pathname === '/api/parents/familias/termos') return send(terms)
      if (url.pathname === `/api/parents/familias/${familyId}/fontes`) {
        sourceReads++
        if (sourceReads === 2)
          return send(
            { error: { code: 'SERVICE_UNAVAILABLE', message: 'Consulta indisponível na prova.' } },
            503,
          )
        if (sourceReads === 4) {
          staleRequested.resolve()
          await releaseStale.promise
          send(sources(1))
          staleResponded.resolve()
          return
        }
        return send(sources(sourceReads >= 5 ? 3 : sourceReads === 3 ? 2 : 1))
      }
      if (request.method === 'POST') assert.equal(request.headers['x-sz-session'], sessionId)
      if (url.pathname === `/api/parents/familias/${familyId}/criancas`) {
        creations.push(body)
        assert.equal(body.source.version, 1)
        return send(
          {
            requestId: body.requestId,
            profileId,
            familyId,
            admission: 'pending',
            responsibility: 'confirmed',
          },
          202,
        )
      }
      if (url.pathname === `/api/parents/children/${profileId}/admissao`) {
        admissionReads++
        if (admissionReads === 1)
          return send(
            { error: { code: 'SERVICE_UNAVAILABLE', message: 'Consulta indisponível na prova.' } },
            503,
          )
        return send(admission('needs_action', 1, 'PROFILE_CAPACITY_FULL'))
      }
      if (url.pathname === `/api/parents/children/${profileId}/admissao/trocas`) {
        changes.push(body)
        assert.equal(body.source.version, 2)
        assert.equal(body.source.id, sourceId)
        assert.equal(body.expectedAttemptId, attemptId)
        assert.equal(body.expectedVersion, 1)
        return send(admission('admitted', 2))
      }
      assert.fail(`Rota inesperada: ${request.method} ${url.pathname}`)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    await page.goto(`${origin}/pais/familia/nova`)
    await page.getByLabel('Nome completo (só a família e o certificado veem)').fill('Criança Teste')
    await page.getByLabel('Apelido (o que aparece para os colegas)').fill('Lia')
    await page.getByLabel('Data de nascimento', { exact: true }).fill('2017-01-02')
    await page.getByRole('radio').check()
    await page.getByRole('checkbox', { name: /Li o texto acima/ }).check()
    await page.getByRole('checkbox', { name: /Declaro que a data/ }).check()
    await assertFonts()
    await page.screenshot({ path: join(artifacts, 'formulario-tablet.png'), fullPage: true })
    await page.getByRole('button', { name: 'Criar o perfil', exact: true }).click()
    await page.getByText(/A fonte escolhida está sem vaga/).waitFor()
    await page.getByRole('button', { name: 'Atualizar acessos disponíveis', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Atualizar acessos disponíveis', exact: true }).click()
    const retry = page.getByRole('button', { name: /Tentar novamente com Compra da família/ })
    await retry.waitFor()
    assert.equal(await page.getByRole('alert').count(), 0)
    await page.setViewportSize({ width: 390, height: 844 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    )
    await page.screenshot({ path: join(artifacts, 'retomada-celular.png'), fullPage: true })
    await retry.click()
    await page.getByRole('link', { name: 'Abrir a página da criança', exact: true }).waitFor()
    assert.equal(creations.length, 1)
    assert.equal(changes.length, 1)
    assert.equal(changes[0].action, 'replace_source')
    await page.setViewportSize({ width: 1366, height: 900 })
    await page.screenshot({ path: join(artifacts, 'admitido-desktop.png'), fullPage: true })
    // Remontar durante uma leitura lenta cancela a consulta: ela não substitui
    // o inventário da montagem seguinte quando sua resposta atrasada chega.
    await page.getByRole('button', { name: 'Reabrir a tela da prova', exact: true }).click()
    await staleRequested.promise
    await page.getByRole('button', { name: 'Reabrir a tela da prova', exact: true }).click()
    await page.getByText('4 de 4 vagas livres', { exact: true }).waitFor()
    const value = await page.getByRole('radio').inputValue()
    assert.equal(value, `purchase:${sourceId}:3`)
    releaseStale.resolve()
    await staleResponded.promise
    await page.getByRole('radio').check()
    assert.equal(await page.getByRole('radio').inputValue(), value)
    assert.equal(creations.length, 1)
  },
)
