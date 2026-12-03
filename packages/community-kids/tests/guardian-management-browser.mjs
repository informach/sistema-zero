import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { runKidsComponentBrowser } from './fixtures/kids-component-browser.mjs'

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
  accepts = new Map(),
  mutations = [],
  requests = [],
  tokenById = new Map()
let lostIssue = true,
  lostAccept = true,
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

await runKidsComponentBrowser(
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
      if (
        request.method === 'GET' &&
        url.pathname === `/api/parents/children/${profileId}/guardians`
      )
        return send(view())
      if (request.method === 'POST' && url.pathname === '/api/parents/guardian-invitations') {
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
        request.method === 'POST' &&
        url.pathname === '/api/parents/guardian-invitations/preview'
      ) {
        if (body.token !== activeToken) return error(send, 'FORBIDDEN', 403)
        const invitation = invitations.find((item) => tokenById.get(item.id) === body.token)
        if (!invitation || ['withdrawn', 'expired'].includes(invitation.state))
          return error(send, 'FORBIDDEN', 403)
        return send({
          invitationId: invitation.id,
          profileId,
          profileLabel: 'Lia',
          inviterLabel: 'Ana',
          permissions: invitation.permissions,
          expiresAt: invitation.expiresAt,
          state: invitation.state,
        })
      }
      if (
        request.method === 'POST' &&
        url.pathname === '/api/parents/guardian-invitations/accept'
      ) {
        if (body.token !== activeToken) return error(send, 'FORBIDDEN', 403)
        if (!accepts.has(body.requestId)) {
          const invitation = invitations.find((item) => tokenById.get(item.id) === body.token)
          invitation.state = 'accepted'
          guardians.push({
            userId: recipientId,
            label: 'Carlos',
            role: 'companion',
            state: 'active',
            current: true,
            permissions: invitation.permissions,
            authorizationVersion: 1,
          })
          accepts.set(body.requestId, { profileId, authorizationVersion: 1 })
        }
        if (lostAccept) {
          lostAccept = false
          return error(send, 'SERVICE_UNAVAILABLE', 503)
        }
        return send(accepts.get(body.requestId))
      }
      if (
        request.method === 'DELETE' &&
        url.pathname === `/api/parents/children/${profileId}/guardians/${recipientId}`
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
      if (request.method === 'POST' && url.pathname === '/api/auth/guardian-signup') {
        assert.deepEqual(Object.keys(body).sort(), ['email', 'firstName', 'lastName', 'password'])
        if (body.password.length < 14)
          return send(
            {
              error: {
                code: 'VALIDATION_ERROR',
                message: 'A senha deve ter ao menos 14 caracteres',
              },
            },
            400,
          )
        return send({ next: '/pais/responsaveis/convite' }, 201)
      }
      throw new Error(`Rota inesperada na prova de interface: ${request.method} ${url.pathname}`)
    },
  },
  async ({ page, origin, artifacts, requests: urls, assertFonts }) => {
    await page.goto(`${origin}/pais/responsaveis`)
    await page.getByText('Ana (você)', { exact: true }).waitFor()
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
      (item) => item.path === '/api/parents/guardian-invitations',
    )
    assert.equal(issueRequests.length, 2)
    assert.deepEqual(issueRequests[0].body, issueRequests[1].body)
    assert.equal(await page.getByLabel('Link privado do convite').count(), 0)
    await page.getByRole('button', { name: 'Gerar novo link', exact: true }).click()
    await page.locator('form').getByRole('button', { name: 'Gerar novo link', exact: true }).click()
    const linkInput = page.getByLabel('Link privado do convite', { exact: true })
    await linkInput.waitFor()
    const link = await linkInput.inputValue(),
      parsed = new URL(link)
    assert.equal(parsed.pathname, '/convite/responsavel')
    assert.equal(parsed.search, '')
    assert.equal(parsed.hash, `#token=${activeToken}`)
    const replacement = requests
      .filter((item) => item.path === '/api/parents/guardian-invitations')
      .at(-1).body
    assert.notEqual(replacement.requestId, issueRequests[0].body.requestId)
    assert.equal(replacement.replaces.invitationId, invitations[0].id)
    await page.getByRole('button', { name: 'Copiar link', exact: true }).click()
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), link)
    await page.goto(link)
    await page.getByRole('link', { name: 'Continuar com minha conta', exact: true }).waitFor()
    assert.equal(new URL(page.url()).hash, '')
    assert.equal(
      await page.evaluate(
        () => JSON.parse(sessionStorage.getItem('sz:guardian-invitation:v1')).token,
      ),
      activeToken,
    )
    await page.getByRole('link', { name: 'Continuar com minha conta', exact: true }).click()
    await page.getByRole('heading', { name: 'Lia', exact: true }).waitFor()
    const accept = page.getByRole('button', { name: 'Aceitar convite', exact: true })
    assert.equal(await accept.isDisabled(), true)
    await page.getByRole('checkbox').check()
    await accept.click()
    await page.getByRole('alert').waitFor()
    await accept.click()
    await page.getByRole('heading', { name: 'Seu vínculo está confirmado', exact: true }).waitFor()
    assert.equal(
      await page.evaluate(() => sessionStorage.getItem('sz:guardian-invitation:v1')),
      null,
    )
    const acceptRequests = requests.filter((item) => item.path.endsWith('/accept'))
    assert.equal(acceptRequests.length, 2)
    assert.deepEqual(acceptRequests[0].body, acceptRequests[1].body)
    await page.screenshot({ path: join(artifacts, 'convite-aceito.png'), fullPage: true })
    await page.goto(`${origin}/pais/responsaveis`)
    await page.getByText('Carlos', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Encerrar vínculo', exact: true }).click()
    const dialog = page.getByRole('dialog'),
      confirm = dialog.getByRole('button', { name: 'Encerrar vínculo', exact: true })
    await confirm.click()
    await dialog.getByRole('alert').waitFor()
    await confirm.click()
    await page.getByText('Vínculo encerrado', { exact: true }).waitFor()
    assert.deepEqual(mutations[0], mutations[1])
    guardians[1].state = 'active'
    guardians[1].current = true
    guardians[1].authorizationVersion++
    reauth = true
    await page.reload()
    await page.getByRole('button', { name: 'Encerrar vínculo', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Encerrar vínculo', exact: true })
      .click()
    const login = page
      .getByRole('dialog')
      .getByRole('link', { name: 'Entrar como responsável', exact: true })
    await login.waitFor()
    assert.equal(
      new URL(await login.getAttribute('href'), origin).searchParams.get('next'),
      `/pais/responsaveis?perfil=${profileId}`,
    )
    assert.equal(guardians[1].state, 'active')
    assert.equal(
      urls.some((url) => url.includes(activeToken)),
      false,
    )
    reauth = false
    await page.goto(`${origin}/convite/responsavel#token=${activeToken}`)
    await page.getByRole('button', { name: 'Criar minha conta', exact: true }).click()
    await page.getByLabel('Nome', { exact: true }).fill('Carlos')
    await page.getByLabel('Sobrenome', { exact: true }).fill('Teste')
    await page.getByLabel('Email convidado', { exact: true }).fill('carlos@example.test')
    await page.getByLabel('Crie uma senha', { exact: true }).fill('Senha12345')
    await page.getByRole('button', { name: 'Criar conta e continuar', exact: true }).click()
    await page.getByText('Use uma senha com pelo menos 14 caracteres.', { exact: true }).waitFor()
    await page.getByLabel('Crie uma senha', { exact: true }).fill('senha-de-teste-123')
    await page.getByRole('button', { name: 'Criar conta e continuar', exact: true }).click()
    await page.waitForURL(`${origin}/pais/responsaveis/convite`)
    assert.equal(requests.filter((item) => item.path === '/api/auth/guardian-signup').length, 2)
    console.log(
      'OK: componentes reais e cinco larguras; convite com entrega perdida e reemissão, fragmento privado, aceite e retirada repetíveis, autenticação recente e cadastro. Transporte controlado; autoridade/SQL qualificados separadamente.',
    )
  },
)
