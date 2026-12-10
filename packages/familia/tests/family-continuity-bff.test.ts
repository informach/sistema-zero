import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { createFamilyContinuityRoutes } from '../src/server/family-continuity'

const user: SessionUser = {
  id: randomUUID(),
  regularSessionId: randomUUID(),
  email: 'titular@example.invalid',
  firstName: 'Titular',
  lastName: 'Sintético',
  role: 'customer',
  status: 'active',
}
const now = Date.parse('2026-12-10T12:00:00Z')
const profileId = randomUUID()
const ownership = {
  profileId,
  userId: user.id,
  confirmedAt: new Date(now).toISOString(),
  version: 1,
}
function setup(session: SessionUser | null = user) {
  let reply: GatewayResponse<unknown> = { status: 200, body: { ownership: null } }
  const calls: { path: string; body?: unknown; method?: string }[] = []
  const signals: (AbortSignal | undefined)[] = []
  const routes = createFamilyContinuityRoutes({
    getSession: async () => session,
    clock: () => now,
    gatewayFetch: async <T>(
      path: string,
      opts?: { body?: unknown; method?: string; signal?: AbortSignal },
    ) => {
      const { signal, ...command } = opts ?? {}
      signals.push(signal)
      calls.push({ path, ...command })
      return reply as GatewayResponse<T>
    },
  })
  return {
    routes,
    calls,
    signals,
    respond: (value: GatewayResponse<unknown>) => {
      reply = value
    },
  }
}
function request(body?: unknown, document = user.regularSessionId, query = '') {
  return new Request(`https://familia.example.invalid/api/familia/continuidade${query}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      'content-type': 'application/json',
      ...(document ? { 'x-sz-session': document } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

test('todas as operações exigem a conta própria e o documento da mesma sessão antes do Auth', async () => {
  for (const session of [
    null,
    { ...user, status: 'blocked' as const },
    { ...user, act: { sub: randomUUID() } } as SessionUser,
  ]) {
    const f = setup(session)
    const handlers = [
      f.routes.removal.GET,
      f.routes.removal.POST,
      f.routes.cancelRemoval.POST,
      f.routes.consentReview.POST,
      f.routes.consents.POST,
      f.routes.studyGrants.GET,
      f.routes.studyGrants.DELETE,
      f.routes.preferences.GET,
      f.routes.code.POST,
      f.routes.preview.POST,
      f.routes.own.GET,
      f.routes.directory.GET,
      f.routes.invite.POST,
      f.routes.withdraw.POST,
      f.routes.claim.POST,
      f.routes.delegations.PUT,
      f.routes.studyCode.POST,
    ]
    for (const handler of handlers)
      expect((await handler(request({}))).status).toBe(session ? 403 : 401)
    expect(f.calls).toEqual([])
  }
  const f = setup()
  expect((await f.routes.code.POST(request({}, randomUUID()))).status).toBe(409)
  expect((await f.routes.own.GET(request(undefined, randomUUID()))).status).toBe(409)
  expect((await f.routes.studyGrants.GET(request(undefined, randomUUID()))).status).toBe(409)
  expect((await f.routes.studyGrants.DELETE(request({}, randomUUID()))).status).toBe(409)
  expect(f.calls).toEqual([])
})

test('exclusão própria não transforma indisponibilidade em ausência e correlaciona pedido e desistência', async () => {
  const f = setup(),
    operationId = randomUUID(),
    query = `?profileId=${profileId}`
  f.respond({ status: 200, body: { removal: null } })
  expect(
    await (await f.routes.removal.GET(request(undefined, user.regularSessionId, query))).json(),
  ).toEqual({ removal: null })
  f.respond({ status: 500, body: { removal: null } })
  expect(
    (await f.routes.removal.GET(request(undefined, user.regularSessionId, query))).status,
  ).toBe(503)
  const command = { profileId, operationId, acknowledged: true }
  const removal = {
    operationId,
    target: { kind: 'learner_profile', profileId },
    state: 'scheduled',
    requestedAt: new Date(now).toISOString(),
    eraseAfter: new Date(now + 7 * 86_400_000).toISOString(),
    cancelledAt: null,
    finalizedAt: null,
  }
  f.respond({ status: 200, body: { removal } })
  expect(await (await f.routes.removal.POST(request(command))).json()).toEqual({ removal })
  expect(f.calls.at(-1)).toEqual({
    path: `/auth/family-continuity/profiles/${profileId}/removal`,
    method: 'POST',
    body: { operationId, acknowledged: true },
  })
  for (const changed of [
    { ...removal, operationId: randomUUID() },
    { ...removal, target: { ...removal.target, profileId: randomUUID() } },
    null,
  ]) {
    f.respond({ status: 200, body: { removal: changed } })
    expect((await f.routes.removal.POST(request(command))).status).toBe(502)
  }
  const count = f.calls.length
  expect((await f.routes.removal.POST(request({ ...command, acknowledged: false }))).status).toBe(
    400,
  )
  expect((await f.routes.removal.POST(request({ ...command, requestedBy: user.id }))).status).toBe(
    400,
  )
  expect(f.calls).toHaveLength(count)
  const cancelled = {
    ...removal,
    state: 'cancelled',
    cancelledAt: new Date(now + 1000).toISOString(),
  }
  f.respond({ status: 200, body: { removal: cancelled } })
  expect(
    await (await f.routes.cancelRemoval.POST(request({ profileId, operationId }))).json(),
  ).toEqual({ removal: cancelled })
  expect(f.calls.at(-1)).toEqual({
    path: `/auth/family-continuity/profiles/${profileId}/removal/${operationId}/cancel`,
    method: 'POST',
  })
  f.respond({ status: 200, body: { removal } })
  expect((await f.routes.cancelRemoval.POST(request({ profileId, operationId }))).status).toBe(502)
})

test('transporte próprio limita o corpo e acompanha o cancelamento do documento até o gateway', async () => {
  const f = setup()
  expect((await f.routes.preview.POST(request({ token: 'a'.repeat(3000) }))).status).toBe(413)
  const malformed = new Request('https://familia.example.invalid/api/familia/continuidade', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-sz-session': String(user.regularSessionId) },
    body: '{',
  })
  expect((await f.routes.preview.POST(malformed)).status).toBe(400)
  expect(f.calls).toHaveLength(0)
  const controller = new AbortController()
  const own = new Request('https://familia.example.invalid/api/familia/continuidade', {
    headers: { 'x-sz-session': String(user.regularSessionId) },
    signal: controller.signal,
  })
  expect((await f.routes.own.GET(own)).status).toBe(200)
  expect(f.signals[0]).toBe(own.signal)
  controller.abort()
  expect(f.signals[0]?.aborted).toBe(true)
  expect((await f.routes.own.GET(own)).status).toBe(503)
  expect(f.calls).toHaveLength(1)
})

test('consentimento próprio aceita somente a decisão do titular e a finalidade, texto e sequência solicitados', async () => {
  const f = setup(),
    policyId = randomUUID(),
    selection = { profileId, purpose: 'voice_messages', context: { kind: 'platform' } },
    command = {
      ...selection,
      requestId: randomUUID(),
      policyId,
      decision: 'allow',
      expectedSequence: 0,
      replacesDecisionId: null,
    }
  const view = {
    selection,
    policy: {
      id: policyId,
      purpose: selection.purpose,
      contextKind: 'platform',
      policyVersion: 'own-v1',
      textVersion: 'own-v1',
      textSha256: 'a'.repeat(64),
      textBody: 'Escolho usar voz nos meus recados.',
    },
    ownDecision: null,
    effective: { state: 'pending', reason: 'missing_consent' },
    custody: 'family_account',
    blockedByGeneralDecision: false,
    reauthenticationRequired: false,
    canAllow: true,
  }
  f.respond({ status: 200, body: view })
  expect(await (await f.routes.consentReview.POST(request(selection))).json()).toEqual(view)
  expect(f.calls.at(-1)).toEqual({
    path: '/auth/family-continuity/consents/review',
    method: 'POST',
    body: selection,
  })
  f.respond({
    status: 200,
    body: { ...view, selection: { ...selection, profileId: randomUUID() } },
  })
  expect((await f.routes.consentReview.POST(request(selection))).status).toBe(502)
  const receipt = {
    id: randomUUID(),
    profileId,
    userId: user.id,
    purpose: selection.purpose,
    context: selection.context,
    decision: 'allow',
    sequence: 1,
    policyId,
    policyVersion: 'own-v1',
    textVersion: 'own-v1',
    textSha256: 'a'.repeat(64),
    replacesDecisionId: null,
    createdAt: new Date(now).toISOString(),
    expiresAt: null,
    guardianAuthorizationVersion: null,
    authorityDecisionRef: null,
    ownerAuthorizationVersion: 1,
  }
  f.respond({ status: 200, body: receipt })
  expect(await (await f.routes.consents.POST(request(command))).json()).toEqual(receipt)
  for (const changes of [
    { userId: randomUUID() },
    { profileId: randomUUID() },
    { policyId: randomUUID() },
    { purpose: 'social_publication' },
    { sequence: 2 },
    { decision: 'deny' },
    {
      guardianAuthorizationVersion: 1,
      authorityDecisionRef: randomUUID(),
      ownerAuthorizationVersion: undefined,
    },
  ]) {
    f.respond({ status: 200, body: { ...receipt, ...changes } })
    expect((await f.routes.consents.POST(request(command))).status).toBe(502)
  }
  const count = f.calls.length
  expect((await f.routes.consents.POST(request({ ...command, userId: user.id }))).status).toBe(400)
  expect(f.calls).toHaveLength(count)
  f.respond({
    status: 409,
    body: { error: { code: 'CONSENT_VERSION_CONFLICT', message: 'A decisão mudou.' } },
  })
  const conflict = await f.routes.consents.POST(request(command))
  expect(conflict.status).toBe(409)
  expect(await conflict.json()).toEqual({
    error: { code: 'CONSENT_VERSION_CONFLICT', message: 'A decisão mudou.' },
  })
})

test('acessos próprios conferem perfil, página e janela antes de mostrar aparelhos ou aceitar encerramento', async () => {
  const f = setup(),
    grantId = randomUUID()
  const page = {
    profileId,
    grants: [
      {
        id: grantId,
        label: 'Meu aparelho',
        createdAt: new Date(now - 1000).toISOString(),
        expiresAt: new Date(now + 60_000).toISOString(),
        lastUsedAt: null,
      },
    ],
    nextCursor: null,
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 1500).toISOString(),
  }
  const query = `?profileId=${profileId}&limit=1`
  f.respond({ status: 200, body: page })
  const result = await f.routes.studyGrants.GET(request(undefined, user.regularSessionId, query))
  expect(result.status).toBe(200)
  expect(await result.json()).toEqual(page)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls[0]).toEqual({
    path: `/auth/family-continuity/profiles/${profileId}/study-grants?limit=1`,
  })
  for (const changes of [
    { profileId: randomUUID() },
    { checkedAt: new Date(now + 1000).toISOString() },
    {
      checkedAt: new Date(now - 3000).toISOString(),
      validUntil: new Date(now - 1000).toISOString(),
    },
    { grants: [{ ...page.grants[0], accountUserId: user.id }] },
    { grants: [...page.grants, { ...page.grants[0], id: randomUUID() }] },
  ]) {
    f.respond({ status: 200, body: { ...page, ...changes } })
    expect(
      (await f.routes.studyGrants.GET(request(undefined, user.regularSessionId, query))).status,
    ).toBe(503)
  }
  f.respond({ status: 200, body: page })
  expect(
    (
      await f.routes.studyGrants.GET(
        request(undefined, user.regularSessionId, `${query}&cursor=${grantId}`),
      )
    ).status,
  ).toBe(503)
  const count = f.calls.length
  expect(
    (
      await f.routes.studyGrants.GET(
        request(undefined, user.regularSessionId, `${query}&profileId=${profileId}`),
      )
    ).status,
  ).toBe(400)
  expect(
    (await f.routes.studyGrants.DELETE(request({ profileId, grantId, accountUserId: user.id })))
      .status,
  ).toBe(400)
  expect(f.calls.length).toBe(count)
  const receipt = { profileId, grantId, revoked: true }
  f.respond({ status: 200, body: receipt })
  const closed = await f.routes.studyGrants.DELETE(request({ profileId, grantId }))
  expect(await closed.json()).toEqual(receipt)
  expect(f.calls.at(-1)).toEqual({
    path: `/auth/family-continuity/profiles/${profileId}/study-grants/${grantId}`,
    method: 'DELETE',
  })
  f.respond({ status: 200, body: { ...receipt, grantId: randomUUID() } })
  expect((await f.routes.studyGrants.DELETE(request({ profileId, grantId }))).status).toBe(502)
})

test('código próprio só é solicitado pela sessão do documento e não é consumido no envio', async () => {
  const f = setup()
  f.respond({ status: 200, body: { ok: true, sent: true } })
  const sent = await f.routes.code.POST(request({}))
  expect(await sent.json()).toEqual({ sent: true })
  expect(sent.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls).toEqual([{ path: '/auth/session/step-up/request', method: 'POST' }])
  expect((await f.routes.code.POST(request({ email: 'other@example.invalid' }))).status).toBe(400)
  expect(f.calls.length).toBe(1)
  f.respond({ status: 200, body: { ok: true, sent: false } })
  expect(await (await f.routes.code.POST(request({}))).json()).toEqual({ sent: false })
  f.respond({ status: 200, body: { ok: true, sent: true, private: 'unexpected' } })
  expect((await f.routes.code.POST(request({}))).status).toBe(502)
})

test('código de estudo mantém o perfil e o prazo reais, sem aceitar resposta de outro sujeito', async () => {
  const f = setup()
  const body = {
    profileId,
    code: 'ABCDE-FGHJK',
    issuedAt: new Date(now).toISOString(),
    codeExpiresAt: new Date(now + 60_000).toISOString(),
    durationDays: 30,
  }
  f.respond({ status: 200, body })
  const response = await f.routes.studyCode.POST(request({ profileId }))
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(body)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(f.calls).toEqual([
    { path: '/auth/family-continuity/study-codes', method: 'POST', body: { profileId } },
  ])
  for (const changes of [
    { profileId: randomUUID() },
    { code: 'ABCDE-FG0JK' },
    {
      issuedAt: new Date(now - 120_000).toISOString(),
      codeExpiresAt: new Date(now - 60_000).toISOString(),
    },
    { issuedAt: new Date(now + 1000).toISOString() },
    { codeExpiresAt: new Date(now + 600_001).toISOString() },
  ]) {
    f.respond({ status: 200, body: { ...body, ...changes } })
    expect((await f.routes.studyCode.POST(request({ profileId }))).status).toBe(502)
  }
})

test('a leitura não confunde resposta ausente ou titular alheio com ausência de vínculo próprio', async () => {
  const f = setup()
  f.respond({ status: 200, body: { ownership } })
  const response = await f.routes.own.GET(request())
  expect(await response.json()).toEqual({ ownership })
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  f.respond({ status: 200, body: { ownership: { ...ownership, userId: randomUUID() } } })
  expect((await f.routes.own.GET(request())).status).toBe(502)
  f.respond({ status: 200, body: {} })
  expect((await f.routes.own.GET(request())).status).toBe(502)
  f.respond({ status: 404, body: null })
  expect((await f.routes.own.GET(request())).status).toBe(503)
})

test('preferências exigem o perfil próprio e prazo atual; dados privados extras não atravessam o BFF', async () => {
  const f = setup()
  const view = {
    ownership,
    label: 'Meu apelido',
    stage: 'adult_dependent',
    dependentUntil: '2030-01-01T03:00:00Z',
    guardians: [],
    nextCursor: null,
    checkedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 1500).toISOString(),
  }
  const req = () => request(undefined, user.regularSessionId, `?profileId=${profileId}&limit=1`)
  f.respond({ status: 200, body: view })
  expect(await (await f.routes.preferences.GET(req())).json()).toEqual(view)
  expect(f.calls[0]?.path).toBe(`/auth/family-continuity/profiles/${profileId}/preferences?limit=1`)
  for (const body of [
    { ...view, ownership: { ...ownership, userId: randomUUID() } },
    { ...view, ownership: { ...ownership, profileId: randomUUID() } },
    { ...view, validUntil: new Date(now).toISOString() },
    { ...view, birthDate: '2000-01-01' },
  ]) {
    f.respond({ status: 200, body })
    expect((await f.routes.preferences.GET(req())).status).toBe(503)
  }
  expect(
    (
      await f.routes.preferences.GET(
        request(undefined, user.regularSessionId, `?profileId=${profileId}&profileId=${profileId}`),
      )
    ).status,
  ).toBe(400)
})

test('retirada inexistente aceita versão zero; escolha existente exige recibo consecutivo', async () => {
  const f = setup()
  const body = { profileId, guardianUserId: randomUUID(), expectedVersion: 0, permissions: [] }
  f.respond({ status: 200, body: { version: 0 } })
  expect((await f.routes.delegations.PUT(request(body))).status).toBe(200)
  expect(
    (await f.routes.delegations.PUT(request({ ...body, permissions: ['read_progress'] }))).status,
  ).toBe(502)
  expect((await f.routes.delegations.PUT(request({ ...body, expectedVersion: 1 }))).status).toBe(
    502,
  )
  f.respond({ status: 200, body: { version: 2 } })
  expect(
    await (await f.routes.delegations.PUT(request({ ...body, expectedVersion: 1 }))).json(),
  ).toEqual({ version: 2 })
})

test('prévia não repassa contato privado nem confirmação concluída de outro usuário', async () => {
  const f = setup()
  const body = { token: 'a'.repeat(64) }
  const pending = {
    state: 'pending',
    profileId,
    label: 'Apelido',
    confirmedBy: 'Responsável',
    expiresAt: new Date(now + 60000).toISOString(),
  }
  f.respond({ status: 200, body: pending })
  expect(await (await f.routes.preview.POST(request(body))).json()).toEqual(pending)
  f.respond({ status: 200, body: { ...pending, expiresAt: new Date(now).toISOString() } })
  expect((await f.routes.preview.POST(request(body))).status).toBe(502)
  f.respond({ status: 200, body: { ...pending, recipientEmail: 'private@example.invalid' } })
  expect((await f.routes.preview.POST(request(body))).status).toBe(502)
  f.respond({
    status: 200,
    body: { state: 'completed', ownership: { ...ownership, userId: randomUUID() } },
  })
  expect((await f.routes.preview.POST(request(body))).status).toBe(502)
})

test('diretório conserva cursor e janela real; resposta vencida ou privada não vira lista vazia', async () => {
  const f = setup()
  const page = {
    items: [],
    nextCursor: null,
    checkedAt: new Date(now - 100).toISOString(),
    validUntil: new Date(now + 1000).toISOString(),
  }
  f.respond({ status: 200, body: page })
  expect(
    await (
      await f.routes.directory.GET(request(undefined, user.regularSessionId, '?limit=1'))
    ).json(),
  ).toEqual(page)
  expect(f.calls[0]?.path).toBe('/auth/family-continuity/directory?limit=1')
  f.respond({ status: 200, body: { ...page, validUntil: new Date(now).toISOString() } })
  expect((await f.routes.directory.GET(request())).status).toBe(503)
  f.respond({ status: 200, body: { ...page, contact: 'private@example.invalid' } })
  expect((await f.routes.directory.GET(request())).status).toBe(503)
  const before = f.calls.length
  expect(
    (await f.routes.directory.GET(request(undefined, user.regularSessionId, '?limit=1&limit=20')))
      .status,
  ).toBe(400)
  expect(
    (await f.routes.directory.GET(request(undefined, user.regularSessionId, '?userId=alheio')))
      .status,
  ).toBe(400)
  expect(f.calls.length).toBe(before)
})

test('convite mantém a operação nominal original e recusa ator no formulário ou resposta de outro perfil', async () => {
  const f = setup()
  const body = { requestId: randomUUID(), profileId, recipientEmail: 'pessoa@example.invalid' }
  const view = {
    requestId: body.requestId,
    profileId,
    state: 'pending',
    expiresAt: new Date(now + 60000).toISOString(),
    token: 'a'.repeat(64),
  }
  f.respond({ status: 200, body: view })
  expect(await (await f.routes.invite.POST(request(body))).json()).toEqual(view)
  expect(f.calls[0]).toEqual({ path: '/auth/family-continuity/invitations', method: 'POST', body })
  expect((await f.routes.invite.POST(request({ ...body, userId: user.id }))).status).toBe(400)
  expect(f.calls.length).toBe(1)
  f.respond({ status: 200, body: { ...view, profileId: randomUUID() } })
  expect((await f.routes.invite.POST(request(body))).status).toBe(502)
})

test('claim só devolve o vínculo do titular autenticado e preserva a recusa de código sem expor erro interno', async () => {
  const f = setup()
  const body = {
    token: 'a'.repeat(64),
    code: '012345',
    policyVersion: 'family-continuity-v1',
    acknowledgeOwnProfile: true,
  }
  f.respond({ status: 200, body: ownership })
  expect(await (await f.routes.claim.POST(request(body))).json()).toEqual(ownership)
  f.respond({
    status: 400,
    body: { error: { code: 'INVALID_OTP', message: 'O código não confere.' } },
  })
  expect(await (await f.routes.claim.POST(request(body))).json()).toEqual({
    error: { code: 'INVALID_OTP', message: 'O código não confere.' },
  })
  f.respond({
    status: 500,
    body: { error: { code: 'INTERNAL_ERROR', message: 'SQL private failure' } },
  })
  const failed = await f.routes.claim.POST(request(body))
  expect(failed.status).toBe(503)
  expect(await failed.text()).not.toContain('SQL')
  f.respond({ status: 429, body: null, retryAfter: '15' })
  const limited = await f.routes.claim.POST(request(body))
  expect(limited.status).toBe(429)
  expect(limited.headers.get('retry-after')).toBe('15')
})
