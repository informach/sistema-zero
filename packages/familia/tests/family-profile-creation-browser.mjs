import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

// UI real, transporte controlado. Não qualifica Auth, licenças ou implantação.
const familyId = randomUUID(),
  profileId = randomUUID(),
  attemptId = randomUUID(),
  sourceId = randomUUID(),
  sessionId = randomUUID(),
  otherFamilyId = randomUUID(),
  sha = 'a'.repeat(64),
  changes = [],
  creations = [],
  receipts = new Map(),
  closed = new Set(),
  acknowledged = new Set(),
  admission = (state, version, failureCode = null) => ({
    profileId,
    attemptId,
    version,
    state,
    source: { kind: 'purchase', id: sourceId, version: state === 'admitted' ? 3 : 2 },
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
let pacoteCheio = true,
  sourceReads = 0,
  admissionReads = 0,
  changed = false,
  uncertain = false,
  cancelled = false,
  lostAcknowledgement = true
await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/family-profile-creation-browser.tsx',
    artifacts: 'criacao-familiar',
    sessionId,
    api: async (request, url, send) => {
      let raw = ''
      for await (const chunk of request) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      // The menu uses the guardian directory; its navigation has a separate browser proof.
      if (url.pathname === '/api/familia/experimentar') {
        assert.equal(request.method, 'GET')
        assert.equal(url.searchParams.get('status'), '1')
        return send({ state: 'hidden' })
      }
      if (url.pathname === '/api/familia/learners') return send({ profiles: [], nextCursor: null })
      if (url.pathname === '/api/familia/avatares') return send({ avatars: {} })
      if (url.pathname === '/api/familia/familias/criacao')
        return send({
          families: [
            {
              familyId: pacoteCheio || url.searchParams.has('cursor') ? familyId : otherFamilyId,
              version: 1,
              label: url.searchParams.has('cursor') ? 'Família de Ana' : 'Família de Bia',
              createdAt: '2026-12-01T12:00:00.000Z',
            },
          ],
          page: {
            limit: 1,
            nextCursor: pacoteCheio || url.searchParams.has('cursor') ? null : otherFamilyId,
          },
        })
      if (url.pathname === '/api/familia/profile-requests') {
        const kind = url.searchParams.get('kind')
        return send({
          kind,
          requests: [...receipts.values()].filter(
            (item) => item.kind === kind && !acknowledged.has(`${item.kind}:${item.requestId}`),
          ),
          page: { limit: 20, nextCursor: null },
        })
      }
      const recovery =
        /^\/api\/familia\/profile-requests\/(create|change)\/([^/]+)(?:\/(close-if-uncommitted|acknowledgement))?$/.exec(
          url.pathname,
        )
      if (recovery) {
        const [, kind, requestId, action] = recovery,
          key = `${kind}:${requestId}`,
          ref = { kind, requestId }
        if (action) assert.equal(request.headers['x-sz-session'], sessionId)
        if (action === 'acknowledgement') {
          assert.ok(receipts.has(key))
          acknowledged.add(key)
          if (lostAcknowledgement) {
            lostAcknowledgement = false
            return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
          }
          return send({ ...ref, state: 'acknowledged', acknowledgedAt: '2026-12-01T12:00:00.000Z' })
        }
        if (receipts.has(key)) return send(receipts.get(key))
        if (action === 'close-if-uncommitted') closed.add(key)
        return send(
          closed.has(key)
            ? { ...ref, state: 'closed_without_effect', closedAt: '2026-12-01T12:00:00.000Z' }
            : { ...ref, state: 'not_observed' },
        )
      }
      if (url.pathname === '/api/familia/familias/termos') return send(terms)
      if (url.pathname === `/api/familia/familias/${familyId}/fontes`) {
        if (pacoteCheio) {
          const lotado = sources(1)
          lotado.sources[0].allocated = 2
          lotado.sources[0].resources.push({ kind: 'digital_catalog', audience: 'family' })
          return send(lotado)
        }
        sourceReads++
        if (sourceReads === 3)
          return send(
            { error: { code: 'SERVICE_UNAVAILABLE', message: 'Consulta indisponível na prova.' } },
            503,
          )
        return send(sources(sourceReads >= 4 ? 3 : sourceReads === 2 ? 2 : 1))
      }
      if (request.method === 'POST') assert.equal(request.headers['x-sz-session'], sessionId)
      if (url.pathname === `/api/familia/familias/${familyId}/criancas`) {
        creations.push(body)
        if (closed.has(`create:${body.requestId}`))
          return send({ error: { code: 'PROFILE_CREATION_CONFLICT' } }, 409)
        if (uncertain) return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
        assert.equal(body.source.version, 2)
        receipts.set(`create:${body.requestId}`, {
          kind: 'create',
          requestId: body.requestId,
          state: 'recorded',
          profileLabel: 'Lia',
          preparation: {
            requestId: body.requestId,
            profileId,
            familyId,
            admission: 'pending',
            responsibility: 'confirmed',
          },
        })
        // SQL commit survived; its HTTP acknowledgement was lost.
        return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      }
      if (url.pathname === `/api/familia/children/${profileId}/admissao`) {
        admissionReads++
        if (admissionReads === 1)
          return send(
            { error: { code: 'SERVICE_UNAVAILABLE', message: 'Consulta indisponível na prova.' } },
            503,
          )
        return send(
          cancelled
            ? admission('cancelled', 3)
            : changed
              ? admission('admitted', 2)
              : admission('needs_action', 1, 'PROFILE_CAPACITY_FULL'),
        )
      }
      if (url.pathname === `/api/familia/children/${profileId}/admissao/trocas`) {
        changes.push(body)
        assert.equal(body.source.version, 3)
        assert.equal(body.source.id, sourceId)
        assert.equal(body.expectedAttemptId, attemptId)
        assert.equal(body.expectedVersion, 1)
        changed = true
        receipts.set(`change:${body.requestId}`, {
          kind: 'change',
          requestId: body.requestId,
          state: 'recorded',
          profileId,
          familyId,
          profileLabel: 'Lia',
          recordedAttemptId: attemptId,
        })
        return send({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      }
      assert.fail(`Rota inesperada: ${request.method} ${url.pathname}`)
    },
  },
  async ({ page, origin, artifacts, assertFonts }) => {
    // Os três passos (A criança, A vaga, Responsabilidade) até o formulário pronto para enviar.
    const preencher = async (tab) => {
      await tab.getByRole('radio', { name: /Família de Ana/ }).check()
      await tab
        .getByLabel('Nome completo (só a família e o certificado veem)')
        .fill('Outra Criança')
      await tab.getByLabel('Apelido (o que aparece para os colegas)').fill('Bia')
      await tab.getByLabel('Data de nascimento', { exact: true }).fill('2016-01-02')
      await tab.getByRole('button', { name: 'Continuar para o passo 2', exact: true }).click()
      await tab.getByRole('radio', { name: /Compra da família/ }).check()
      await tab.getByRole('button', { name: 'Continuar para o passo 3', exact: true }).click()
      await tab.getByRole('checkbox', { name: /Li o texto acima/ }).check()
      await tab.getByRole('checkbox', { name: /Declaro que a data/ }).check()
    }
    const capture = async (name) => {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: join(artifacts, name), fullPage: true })
    }
    // Sem vagas no pacote, não pedir dados pessoais nem vender a base de novo.
    await page.goto(`${origin}/minha-familia/criancas/nova`)
    await page.getByRole('heading', { name: 'Todas as vagas do pacote estão em uso' }).waitFor()
    assert.equal(await page.getByLabel(/Nome completo/).count(), 0)
    assert.equal(
      await page.getByRole('link', { name: 'Ver vagas e compras' }).getAttribute('href'),
      '/conta/compras',
    )
    assert.equal(
      await page.getByRole('link', { name: 'Usar o código da escola' }).getAttribute('href'),
      '/bilhete',
    )
    await capture('sem-vaga-tablet.png')
    pacoteCheio = false
    await page.getByRole('button', { name: 'Atualizar acessos disponíveis' }).click()
    await page.getByLabel(/Nome completo/).waitFor()
    sourceReads = 0
    await page.goto(`${origin}/minha-familia/criancas/nova`)
    await page.getByRole('radio', { name: /Família de Ana/ }).waitFor()
    assert.equal(sourceReads, 0)
    assert.equal(await page.getByText(/Sua família ainda não tem uma fonte/).count(), 0)
    await page.getByRole('radio', { name: /Família de Ana/ }).check()
    await page.getByLabel('Nome completo (só a família e o certificado veem)').fill('Criança Teste')
    await page.getByLabel('Apelido (o que aparece para os colegas)').fill('Lia')
    await page.getByLabel('Data de nascimento', { exact: true }).fill('2017-01-02')
    // A faixa aparece assim que a data é digitada (Mesa da família, lote 3: três passos).
    await page.getByText(/^Faixa .+ \(\d/).waitFor()
    await capture('passo-1-tablet.png')
    await page.getByRole('button', { name: 'Continuar para o passo 2', exact: true }).click()
    await page.getByRole('radio', { name: /Compra da família/ }).check()
    // A única vaga disponível é selecionada novamente, agora com a versão atualizada.
    await page.getByRole('button', { name: 'Atualizar acessos disponíveis', exact: true }).click()
    const updatedSource = page.locator(`input[value="purchase:${sourceId}:2"]`)
    await updatedSource.waitFor()
    assert.equal(await updatedSource.isChecked(), true)
    assert.equal(
      await page
        .getByRole('button', { name: 'Continuar para o passo 3', exact: true })
        .isDisabled(),
      false,
    )
    await capture('passo-2-tablet.png')
    await page.getByRole('button', { name: 'Continuar para o passo 3', exact: true }).click()
    await page.getByRole('checkbox', { name: /Li o texto acima/ }).check()
    assert.equal(
      await page.getByRole('button', { name: 'Criar o perfil', exact: true }).isDisabled(),
      true,
    )
    await page.getByRole('checkbox', { name: /Declaro que a data/ }).check()
    await assertFonts()
    await capture('formulario-tablet.png')
    await page.getByRole('button', { name: 'Criar o perfil', exact: true }).click()
    await page.getByText(/Na tentativa anterior, não havia vaga/).waitFor()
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
    await capture('retomada-celular.png')
    // Reload after a lost creation ACK resumes the same profile, without a new POST.
    await page.reload()
    await page.getByRole('heading', { name: 'Perfil de Lia', exact: true }).waitFor()
    await page.getByRole('button', { name: /Tentar novamente com Compra da família/ }).waitFor()
    assert.equal(creations.length, 1)
    await page.getByRole('button', { name: /Tentar novamente com Compra da família/ }).click()
    await page.getByRole('link', { name: 'Abrir a página da criança', exact: true }).waitFor()
    assert.equal(creations.length, 1)
    assert.equal(changes.length, 1)
    assert.equal(changes[0].action, 'replace_source')
    await page.reload()
    await page.getByRole('link', { name: 'Abrir a página da criança', exact: true }).waitFor()
    assert.equal(creations.length, 1)
    assert.equal(changes.length, 1)
    const journal = await page.evaluate(() =>
      Object.entries(localStorage).filter(([key]) => key.startsWith('sz:profile-requests:')),
    )
    assert.equal(journal.length, 2)
    for (const [, value] of journal)
      assert.deepEqual(Object.keys(JSON.parse(value)).sort(), ['kind', 'requestId', 'version'])
    await page.setViewportSize({ width: 1366, height: 900 })
    await capture('admitido-desktop.png')
    // A new session/device has no journal. Recovering the server-only receipt must
    // persist its reference before an ACK which can commit and lose its response.
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await page.getByRole('link', { name: 'Abrir a página da criança', exact: true }).click()
    await page.getByRole('button', { name: 'Consultar pedidos novamente', exact: true }).click()
    await page.getByRole('link', { name: 'Abrir a página da criança', exact: true }).waitFor()
    assert.equal(creations.length, 1)
    await page.getByRole('link', { name: 'Abrir a página da criança', exact: true }).click()
    await page.waitForURL(`**/minha-familia/crianca/${profileId}`)
    assert.equal(acknowledged.size, 2)
    // A different command loses its body on reload. Absence alone cannot unlock a new form.
    uncertain = true
    await page.goto(`${origin}/minha-familia/criancas/nova`)
    await preencher(page)
    const otherTab = await page.context().newPage()
    await otherTab.goto(`${origin}/minha-familia/criancas/nova`)
    await preencher(otherTab)
    // Hold the real browser lock, queue both ready forms, then release them.
    await page.evaluate(() => {
      void navigator.locks.request(
        'sz:profile-requests:11111111-1111-4111-8111-111111111111',
        () =>
          new Promise((resolve) => {
            window.__releaseProfileRequestLock = resolve
          }),
      )
    })
    await page.waitForFunction(() => typeof window.__releaseProfileRequestLock === 'function')
    await page.getByRole('button', { name: 'Criar o perfil', exact: true }).click()
    // A primeira aba precisa estar na fila antes da segunda para verificar o reenvio nela.
    await page.waitForFunction(async () => (await navigator.locks.query()).pending.length === 1)
    await otherTab.getByRole('button', { name: 'Criar o perfil', exact: true }).click()
    await page.waitForFunction(async () => (await navigator.locks.query()).pending.length === 2)
    await page.bringToFront()
    await page.evaluate(() => window.__releaseProfileRequestLock())
    await page.getByRole('button', { name: 'Reenviar o mesmo pedido', exact: true }).waitFor()
    await otherTab
      .getByRole('button', { name: 'Encerrar esta tentativa com segurança', exact: true })
      .waitFor()
    assert.equal(creations.length, 2)
    await otherTab.close()
    await page.getByRole('button', { name: 'Reenviar o mesmo pedido', exact: true }).click()
    await page.getByRole('button', { name: 'Reenviar o mesmo pedido', exact: true }).waitFor()
    assert.equal(creations.length, 3)
    assert.deepEqual(creations[1], creations[2])
    await page.reload()
    await page
      .getByRole('button', { name: 'Encerrar esta tentativa com segurança', exact: true })
      .waitFor()
    assert.equal(
      await page.getByRole('button', { name: 'Reenviar o mesmo pedido', exact: true }).count(),
      0,
    )
    assert.equal(
      await page.getByLabel('Nome completo (só a família e o certificado veem)').count(),
      0,
    )
    await capture('pedido-incerto.png')
    await page
      .getByRole('button', { name: 'Encerrar esta tentativa com segurança', exact: true })
      .click()
    await page.getByLabel('Nome completo (só a família e o certificado veem)').waitFor()
    assert.equal(closed.size, 1)
    assert.equal(creations.length, 3)
    const cancelledRequest = randomUUID()
    receipts.set(`create:${cancelledRequest}`, {
      kind: 'create',
      requestId: cancelledRequest,
      state: 'recorded',
      profileLabel: 'Lia',
      preparation: {
        requestId: cancelledRequest,
        profileId,
        familyId,
        admission: 'pending',
        responsibility: 'confirmed',
      },
    })
    cancelled = true
    await page.reload()
    await page
      .getByText('A criação foi cancelada. O perfil não foi admitido.', { exact: true })
      .waitFor()
    await page
      .getByRole('button', { name: 'Conferi o cancelamento; voltar para a Família', exact: true })
      .click()
    await page.waitForURL('**/minha-familia/criancas')
    assert.equal(acknowledged.has(`create:${cancelledRequest}`), true)
    assert.equal(creations.length, 3)
  },
)
