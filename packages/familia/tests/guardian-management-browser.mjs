// Responsáveis no Família: gestão equivalente, convites e concordância pela própria sessão. Transporte controlado; SQL é qualificado à parte.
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
      role: 'companion',
      state: 'active',
      current: true,
      permissions,
      authorizationVersion: 1,
    },
  ],
  invitations = [],
  issues = new Map(),
  mutations = [],
  permissionRequests = [],
  responseCommands = new Map(),
  responses = [],
  changes = [],
  requests = [],
  tokenById = new Map()
let lostIssue = true,
  lostRemovalRequest = true,
  lostResponse = true,
  reauth = false,
  activeToken
let acknowledgePermissions
const permissionAcknowledgement = new Promise((resolve) => {
  acknowledgePermissions = resolve
})
let permissionRequestReceived
const permissionSubmission = new Promise((resolve) => {
  permissionRequestReceived = resolve
})
const view = () => ({
  profileId,
  authorizationVersion: 1,
  guardians,
  guardiansNextCursor: null,
  invitations,
  invitationsNextCursor: null,
})
function guardianChange(requestedByUserId, targetUserId, id = randomUUID(), proposedPermissions) {
  const now = new Date()
  const receipt = {
    changeId: id,
    profileId,
    kind: proposedPermissions ? 'permissions' : 'removal',
    ...(proposedPermissions ? { permissions: proposedPermissions } : {}),
    requestedByUserId,
    targetUserId,
    state: 'pending',
    version: 1,
    guardianAuthorizationVersion:
      guardians.find((g) => g.userId === targetUserId)?.authorizationVersion ?? 1,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + 7 * 86400000).toISOString(),
    completedAt: null,
  }
  changes.push(receipt)
  return receipt
}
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
      if (
        request.method === 'GET' &&
        url.pathname === `/api/familia/children/${profileId}/guardians`
      )
        return send(view())
      if (
        request.method === 'GET' &&
        url.pathname === `/api/familia/children/${profileId}/guardian-governance`
      )
        return send({
          profileId,
          canLeave: guardians.filter((g) => g.current).length > 1,
          changes: changes
            .filter((r) => r.state === 'pending')
            .map((receipt) => ({
              receipt,
              actions:
                receipt.targetUserId === userId
                  ? ['approve', 'decline']
                  : receipt.requestedByUserId === userId
                    ? ['withdraw']
                    : [],
            })),
          page: { limit: 25, nextCursor: null },
        })
      if (
        request.method === 'POST' &&
        url.pathname === `/api/familia/children/${profileId}/guardian-removals`
      ) {
        if (reauth) return error(send, 'PARENT_REAUTH_REQUIRED', 403)
        assert.deepEqual(Object.keys(body).sort(), [
          'expectedGuardianVersion',
          'requestId',
          'targetUserId',
        ])
        const guardian = guardians.find((g) => g.userId === body.targetUserId)
        assert.equal(guardian.authorizationVersion, body.expectedGuardianVersion)
        const receipt =
          changes.find((r) => r.changeId === body.requestId) ??
          guardianChange(userId, body.targetUserId, body.requestId)
        mutations.push(body)
        if (lostRemovalRequest) {
          lostRemovalRequest = false
          return error(send, 'SERVICE_UNAVAILABLE', 503)
        }
        return send(receipt, 201)
      }
      if (
        request.method === 'POST' &&
        url.pathname === `/api/familia/children/${profileId}/guardian-permission-changes`
      ) {
        assert.deepEqual(Object.keys(body).sort(), [
          'expectedVersion',
          'guardianUserId',
          'permissions',
          'requestId',
        ])
        const guardian = guardians.find((g) => g.userId === body.guardianUserId)
        assert(guardian)
        assert.equal(guardian.authorizationVersion, body.expectedVersion)
        const receipt = guardianChange(userId, guardian.userId, body.requestId, [
          ...body.permissions,
        ])
        permissionRequests.push(body)
        permissionRequestReceived()
        await permissionAcknowledgement
        return send(receipt)
      }
      const changeAction = /^\/api\/familia\/guardian-removals\/([^/]+)\/(respond|withdraw)$/.exec(
        url.pathname,
      )
      if (request.method === 'POST' && changeAction) {
        const receipt = changes.find((r) => r.changeId === changeAction[1])
        assert(receipt)
        const kind = changeAction[2]
        if (kind === 'withdraw') {
          assert.equal(receipt.requestedByUserId, userId)
          receipt.state = 'withdrawn'
          receipt.version++
          receipt.completedAt = new Date().toISOString()
          return send(receipt)
        }
        assert.equal(receipt.targetUserId, userId)
        responses.push(body)
        if (responseCommands.has(body.requestId)) {
          assert.deepEqual(body, responseCommands.get(body.requestId))
          return send(receipt)
        }
        assert.equal(body.expectedVersion, receipt.version)
        responseCommands.set(body.requestId, body)
        receipt.state = body.decision === 'approve' ? 'approved' : 'declined'
        receipt.completedAt = new Date().toISOString()
        receipt.version++
        if (body.decision === 'approve') {
          const guardian = guardians.find((g) => g.userId === userId)
          if (receipt.kind === 'permissions') {
            guardian.permissions = [...receipt.permissions]
          } else {
            guardian.state = 'revoked'
            guardian.current = false
          }
          guardian.authorizationVersion++
          receipt.guardianAuthorizationVersion = guardian.authorizationVersion
          if (lostResponse) {
            lostResponse = false
            return error(send, 'SERVICE_UNAVAILABLE', 503)
          }
        }
        return send(receipt)
      }
      if (
        request.method === 'POST' &&
        url.pathname === `/api/familia/children/${profileId}/guardianship/leave`
      ) {
        assert.deepEqual(Object.keys(body).sort(), ['expectedGuardianVersion', 'requestId'])
        const guardian = guardians.find((g) => g.userId === userId)
        assert.equal(guardian.authorizationVersion, body.expectedGuardianVersion)
        assert(guardians.some((g) => g.current && g.userId !== userId))
        guardian.state = 'revoked'
        guardian.current = false
        guardian.authorizationVersion++
        const now = new Date().toISOString()
        return send({
          changeId: body.requestId,
          profileId,
          kind: 'self_leave',
          requestedByUserId: userId,
          targetUserId: userId,
          state: 'approved',
          version: 1,
          guardianAuthorizationVersion: guardian.authorizationVersion,
          createdAt: now,
          expiresAt: null,
          completedAt: now,
        })
      }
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
      throw new Error(`Rota inesperada na prova de interface: ${request.method} ${url.pathname}`)
    },
  },
  async ({ page, origin, artifacts, requests: urls, assertFonts }) => {
    await page.goto(`${origin}/minha-familia/responsaveis`)
    await page.getByText('Ana (você)', { exact: true }).waitFor()
    await assertFonts()
    assert.equal(
      await page.getByRole('button', { name: 'Sair da gestão', exact: true }).isDisabled(),
      true,
    )
    for (const width of [1440, 1024, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 1000 })
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        true,
      )
      await page.screenshot({ path: join(artifacts, `responsaveis-${width}.png`), fullPage: true })
    }
    await page.setViewportSize({ width: 1024, height: 1000 })
    for (const label of [
      'Acompanhar a aprendizagem',
      'Conversar sobre as atividades',
      'Organizar atividades, cadastro e aparelhos',
      'Gerenciar autorizações da criança',
    ])
      assert.equal(await page.getByLabel(label, { exact: true }).isChecked(), true)
    await page.getByLabel('Email da pessoa convidada', { exact: true }).fill('carlos@example.test')
    await page.getByRole('button', { name: 'Criar convite', exact: true }).click()
    await page.getByRole('button', { name: 'Tentar a mesma solicitação', exact: true }).click()
    await page.getByText('O convite já foi criado.', { exact: false }).waitFor()
    const issueRequests = requests.filter(
      (item) => item.path === '/api/familia/guardian-invitations',
    )
    assert.equal(issueRequests.length, 2)
    assert.deepEqual(issueRequests[0].body, issueRequests[1].body)
    assert.deepEqual(issueRequests[0].body.permissions, permissions)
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
      role: 'principal',
      state: 'active',
      current: true,
      permissions: invitations.at(-1).permissions,
      authorizationVersion: 1,
    })
    await page.goto(`${origin}/minha-familia/responsaveis`)
    await page.getByRole('heading', { name: 'Carlos', exact: true }).waitFor()
    const carlos = page
      .locator('li')
      .filter({ has: page.getByRole('heading', { name: 'Carlos', exact: true }) })
    const beforePermissions = [...guardians[1].permissions]
    await carlos.getByRole('button', { name: 'Mudar o que pode fazer', exact: true }).click()
    await carlos.getByLabel('Conversar sobre as atividades', { exact: true }).uncheck()
    const permissionClick = carlos
      .getByRole('button', { name: 'Propor mudança', exact: true })
      .click()
    await permissionSubmission
    try {
      for (const checkbox of await carlos.getByRole('checkbox').all())
        assert.equal(await checkbox.isDisabled(), true)
    } finally {
      acknowledgePermissions()
    }
    await permissionClick
    await page
      .getByText(
        'Carlos precisa concordar com a mudança na própria conta. As permissões continuam iguais enquanto isso.',
        { exact: true },
      )
      .waitFor()
    assert.equal(permissionRequests.length, 1)
    assert.equal(permissionRequests[0].guardianUserId, recipientId)
    assert.deepEqual(
      permissionRequests[0].permissions,
      permissions.filter((p) => p !== 'communicate'),
    )
    assert.deepEqual(guardians[1].permissions, beforePermissions)
    assert.equal(guardians[1].authorizationVersion, 1)
    await page.getByRole('button', { name: 'Retirar pedido', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Retirar pedido', exact: true })
      .click()
    await page
      .getByText('O pedido foi retirado. Os vínculos continuam ativos.', { exact: true })
      .waitFor()
    await page.getByText('Nenhum pedido pendente.', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Pedir retirada', exact: true }).click()
    const dialog = page.getByRole('dialog'),
      confirm = dialog.getByRole('button', { name: 'Enviar pedido', exact: true })
    await confirm.click()
    await dialog.getByRole('alert').waitFor()
    await confirm.click()
    await page
      .getByText(
        'Pedido enviado. O acompanhamento continua ativo até a outra pessoa confirmar na própria conta.',
        { exact: true },
      )
      .waitFor()
    assert.deepEqual(mutations[0], mutations[1])
    assert.equal(guardians[1].state, 'active')
    assert.equal(
      requests.some(
        (request) => request.method === 'PATCH' && request.path.includes('/guardians/'),
      ),
      false,
    )
    assert.equal(
      await page.getByRole('button', { name: 'Confirmar minha retirada', exact: true }).count(),
      0,
    )
    await page.getByRole('button', { name: 'Retirar pedido', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Retirar pedido', exact: true })
      .click()
    await page
      .getByText('O pedido foi retirado. Os vínculos continuam ativos.', { exact: true })
      .waitFor()
    assert.equal(guardians[1].state, 'active')
    reauth = true
    await page.reload()
    await page.getByRole('button', { name: 'Pedir retirada', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Enviar pedido', exact: true })
      .click()
    const login = page
      .getByRole('dialog')
      .getByRole('link', { name: 'Entrar como responsável', exact: true })
    await login.waitFor()
    const loginUrl = new URL(await login.getAttribute('href'), origin)
    assert.equal(loginUrl.pathname, '/minha-familia/confirmar')
    assert.equal(
      loginUrl.searchParams.get('next'),
      `/minha-familia/responsaveis?perfil=${profileId}`,
    )
    assert.equal(guardians[1].state, 'active')
    reauth = false
    await page.reload()
    await page.getByRole('button', { name: 'Sair da gestão', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Sair da gestão', exact: true })
      .click()
    await page
      .getByText('Acompanhamento encerrado nesta prova de interface.', { exact: true })
      .waitFor()
    assert.equal(guardians[0].state, 'revoked')
    assert.equal(guardians[1].state, 'active')
    // New proposal, same physical guardian. Approving permissions must never
    // invoke the departure flow or present the destructive removal confirmation.
    guardians[0].state = 'active'
    guardians[0].current = true
    guardians[0].authorizationVersion = 1
    guardians[0].permissions = [...permissions]
    lostResponse = false
    guardianChange(recipientId, userId, randomUUID(), ['read_progress', 'manage_consents'])
    await page.reload()
    await page.getByRole('button', { name: 'Concordar com a mudança', exact: true }).click()
    const permissionDialog = page.getByRole('dialog')
    await permissionDialog
      .getByText(
        'Somente as permissões apresentadas no pedido ficarão ativas. Seu vínculo de responsabilidade continua preservado.',
        { exact: true },
      )
      .waitFor()
    await permissionDialog
      .getByRole('button', { name: 'Concordar com a mudança', exact: true })
      .click()
    await page.getByText('Nenhum pedido pendente.', { exact: true }).waitFor()
    assert.equal(guardians[0].state, 'active')
    assert.deepEqual(guardians[0].permissions, ['read_progress', 'manage_consents'])
    assert.equal(
      await page
        .getByText('Acompanhamento encerrado nesta prova de interface.', { exact: true })
        .count(),
      0,
    )
    // Novo cenário de transporte, explicitamente sintético: a pessoa decide sobre pedido dirigido a ela.
    guardians[0].state = 'active'
    guardians[0].current = true
    guardians[0].authorizationVersion = 1
    lostResponse = true
    guardians[0].permissions = [...permissions]
    guardianChange(recipientId, userId)
    await page.reload()
    await page.getByRole('button', { name: 'Recusar retirada', exact: true }).click()
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Recusar retirada', exact: true })
      .click()
    await page
      .getByText('Você recusou a retirada. Seu acompanhamento continua ativo.', { exact: true })
      .waitFor()
    assert.equal(guardians[0].state, 'active')
    guardianChange(recipientId, userId)
    await page.reload()
    await page.getByRole('button', { name: 'Confirmar minha retirada', exact: true }).click()
    const approval = page.getByRole('dialog'),
      approve = approval.getByRole('button', { name: 'Confirmar minha retirada', exact: true })
    await approve.click()
    await approval.getByRole('alert').waitFor()
    await approve.click()
    await page
      .getByText('Acompanhamento encerrado nesta prova de interface.', { exact: true })
      .waitFor()
    assert.deepEqual(responses.at(-1), responses.at(-2))
    assert.equal(guardians[0].state, 'revoked')
    assert.equal(guardians[1].state, 'active')
    assert.equal(
      urls.some((url) => url.includes(activeToken)),
      false,
    )
    console.log(
      'OK: Família em cinco larguras, gestão por permissão para convidado, convites, pedido sem retirada, recusa, cancelamento, saída própria e confirmação com resposta perdida/retry; nenhuma assinatura inferida. Transporte controlado; autoridade e SQL são qualificados separadamente.',
    )
  },
)
