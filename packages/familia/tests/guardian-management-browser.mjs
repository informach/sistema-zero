// Adultos da casa no Família (Mesa da família, lote 3; antes "Responsáveis", que veio do Kids em
// 12/2026): a grade de permissões, o convite e encerrar o acesso confirmado na própria linha.
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runFamiliaComponentBrowser } from './fixtures/familia-component-browser.mjs'

const profileId = '44444444-aaaa-4444-8444-444444444444',
  userId = '22222222-aaaa-4222-8222-222222222222',
  sessionId = '33333333-aaaa-4333-8333-333333333333',
  recipientId = '55555555-aaaa-4555-8555-555555555555',
  permissions = ['read_progress', 'communicate', 'organize_activities', 'manage_consents'],
  guardians = [
    {
      userId,
      label: 'Ana',
      role: 'principal',
      state: 'active',
      current: true,
      permissions,
      authorizationVersion: 1,
    },
  ],
  invitations = [],
  issues = new Map(),
  mutations = [],
  requests = [],
  tokenById = new Map()
let lostIssue = true,
  lostRevoke = true,
  reauth = false,
  activeToken
const view = () => ({
  profileId,
  authorizationVersion: 1,
  guardians,
  guardiansNextCursor: null,
  invitations,
  invitationsNextCursor: null,
})
const error = (send, code, status) =>
  send({ error: { code, message: 'Resposta controlada da prova de interface.' } }, status)

await runFamiliaComponentBrowser(
  {
    entry: 'tests/fixtures/guardian-management-browser.tsx',
    artifacts: 'responsaveis',
    sessionId,
    api: async (request, url, send) => {
      assert.equal(request.headers['x-sz-session'], sessionId)
      let raw = ''
      for await (const chunk of request) raw += chunk
      const body = raw ? JSON.parse(raw) : null
      requests.push({ path: url.pathname, method: request.method, body })
      if (request.method === 'GET' && url.pathname === '/api/familia/guardians')
        return send({
          profiles: [
            {
              profileId,
              label: 'Lia',
              avatarUrl: null,
              admission: 'ready',
              custodyKind: 'family_account',
              guardian: { role: 'principal', permissions, authorizationVersion: 1 },
            },
          ],
          nextCursor: null,
        })
      if (
        request.method === 'GET' &&
        url.pathname === `/api/familia/children/${profileId}/guardians`
      )
        return send(view())
      if (request.method === 'POST' && url.pathname === '/api/familia/guardian-invitations') {
        assert.equal(body.profileId, profileId)
        assert.deepEqual(Object.keys(body).sort(), [
          'permissions',
          'profileId',
          'recipientEmail',
          'replaces',
          'requestId',
        ])
        if (reauth) return error(send, 'PARENT_REAUTH_REQUIRED', 403)
        if (issues.has(body.requestId))
          return send({ ...issues.get(body.requestId), delivery: null })
        if (body.replaces) {
          const previous = invitations.find((item) => item.id === body.replaces.invitationId)
          assert(previous)
          assert.equal(previous.version, body.replaces.expectedVersion)
          previous.state = 'withdrawn'
          previous.version++
        }
        const id = randomUUID(),
          token = randomBytes(32).toString('base64url'),
          receipt = { invitationId: id, version: 1, delivery: { token } }
        invitations.push({
          id,
          recipientEmail: body.recipientEmail,
          permissions: body.permissions,
          state: 'pending',
          expiresAt: '2027-01-10T12:00:00.000Z',
          version: 1,
        })
        tokenById.set(id, token)
        activeToken = token
        issues.set(body.requestId, receipt)
        if (lostIssue) {
          lostIssue = false
          return error(send, 'SERVICE_UNAVAILABLE', 503)
        }
        return send(receipt)
      }
      if (
        request.method === 'DELETE' &&
        url.pathname === `/api/familia/children/${profileId}/guardians/${recipientId}`
      ) {
        if (reauth) return error(send, 'PARENT_REAUTH_REQUIRED', 403)
        const guardian = guardians.find((item) => item.userId === recipientId)
        if (guardian.state !== 'revoked') {
          guardian.state = 'revoked'
          guardian.current = false
          guardian.authorizationVersion++
        }
        mutations.push(body)
        if (lostRevoke) {
          lostRevoke = false
          return error(send, 'SERVICE_UNAVAILABLE', 503)
        }
        return send({ authorizationVersion: guardian.authorizationVersion })
      }
      throw new Error(`Rota inesperada na prova de interface: ${request.method} ${url.pathname}`)
    },
  },
  async ({ page, origin, artifacts, requests: urls, assertFonts }) => {
    await page.goto(`${origin}/minha-familia/responsaveis`)
    await page.getByRole('heading', { name: 'Ana · você', exact: true }).waitFor()
    await assertFonts()
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({ path: join(artifacts, `responsaveis-${width}.png`), fullPage: true })
    }
    await page.setViewportSize({ width: 1024, height: 1000 })
    await page.getByLabel('Email da pessoa convidada', { exact: true }).fill('carlos@example.test')
    await page.getByLabel('Organizar atividades e aparelhos', { exact: true }).check()
    await page.getByRole('button', { name: 'Criar convite', exact: true }).click()
    await page.getByRole('button', { name: 'Tentar a mesma solicitação', exact: true }).click()
    await page.getByText('O convite já foi criado.', { exact: false }).waitFor()
    const issueRequests = requests.filter(
      (item) => item.path === '/api/familia/guardian-invitations',
    )
    assert.equal(issueRequests.length, 2)
    assert.deepEqual(issueRequests[0].body, issueRequests[1].body)
    assert.equal(await page.getByLabel('Link privado do convite').count(), 0)
    await page
      .getByRole('region', { name: 'Convites esperando' })
      .getByRole('button', { name: 'Gerar novo link', exact: true })
      .click()
    await page.locator('form').getByRole('button', { name: 'Gerar novo link', exact: true }).click()
    const linkInput = page.getByLabel('Link privado do convite', { exact: true })
    await linkInput.waitFor()
    const link = await linkInput.inputValue(),
      parsed = new URL(link)
    assert.equal(parsed.pathname, '/convite/responsavel')
    assert.equal(parsed.search, '')
    assert.equal(parsed.hash, `#token=${activeToken}`)
    const replacement = requests
      .filter((item) => item.path === '/api/familia/guardian-invitations')
      .at(-1).body
    assert.notEqual(replacement.requestId, issueRequests[0].body.requestId)
    assert.equal(replacement.replaces.invitationId, invitations[0].id)
    await page.getByRole('button', { name: 'Copiar link', exact: true }).click()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), link)
    // O aceite do convite é do Kids (a entrada `/convite/responsavel` e o cartão de aceite, provados
    // no `packages/community-kids/tests/guardian-management-browser.mjs`): aqui o Carlos já aceitou.
    invitations.at(-1).state = 'accepted'
    guardians.push({
      userId: recipientId,
      label: 'Carlos',
      role: 'companion',
      state: 'active',
      current: true,
      permissions: invitations.at(-1).permissions,
      authorizationVersion: 1,
      acceptedAt: '2026-12-10T15:00:00.000Z',
    })
    await page.goto(`${origin}/minha-familia/responsaveis`)
    const carlos = page.getByRole('article', { name: 'Carlos' })
    await carlos.waitFor()
    await carlos.getByText(/aceitou o convite em 10 de dezembro/).waitFor()
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({
        path: join(artifacts, `adultos-com-carlos-${width}.png`),
        fullPage: true,
      })
    }
    await page.setViewportSize({ width: 1024, height: 1000 })
    // Encerrar é confirmado na própria linha; a resposta perdida repete o MESMO pedido.
    await carlos.getByRole('button', { name: 'Encerrar o acesso de Carlos', exact: true }).click()
    const confirm = carlos.getByRole('button', { name: 'Encerrar o acesso', exact: true })
    await confirm.click()
    await carlos.getByRole('alert').waitFor()
    await confirm.click()
    await page.getByText(/O acesso de Carlos foi encerrado/).waitFor()
    await carlos.getByText('Acesso encerrado', { exact: true }).waitFor()
    assert.deepEqual(mutations[0], mutations[1])
    guardians[1].state = 'active'
    guardians[1].current = true
    guardians[1].authorizationVersion++
    reauth = true
    await page.reload()
    await carlos.getByRole('button', { name: 'Encerrar o acesso de Carlos', exact: true }).click()
    await carlos.getByRole('button', { name: 'Encerrar o acesso', exact: true }).click()
    // Mesa da família, lote 7: o link é a reserva sem JS; o clique abre o diálogo no lugar.
    const login = carlos.getByRole('link', { name: 'Confirmar que é você', exact: true })
    await login.waitFor()
    const loginUrl = new URL(await login.getAttribute('href'), origin)
    assert.equal(loginUrl.pathname, '/minha-familia/confirmar')
    assert.equal(
      loginUrl.searchParams.get('next'),
      `/minha-familia/responsaveis?perfil=${profileId}`,
    )
    assert.equal(loginUrl.searchParams.get('acao'), 'encerrar-acesso-adulto')
    await login.click()
    const dialogo = page.getByRole('dialog', { name: 'Confirme que é você' })
    await dialogo.waitFor()
    await dialogo.getByRole('button', { name: 'Agora não', exact: true }).click()
    await dialogo.waitFor({ state: 'detached' })
    assert.equal(guardians[1].state, 'active')
    assert.equal(
      urls.some((url) => url.includes(activeToken)),
      false,
    )
    console.log(
      'OK: componentes reais do Família e cinco larguras; convite com entrega perdida e reemissão, link privado do Kids, retirada repetível e autenticação recente. Transporte controlado; autoridade/SQL qualificados separadamente.',
    )
  },
)
