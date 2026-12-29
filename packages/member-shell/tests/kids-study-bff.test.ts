import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import {
  LearnerProfileDetailsReceiptSchema,
  LearnerProfileDetailsSchema,
} from '@sistemazero/core/family-identity'
import { SignJWT } from 'jose'

mock.module('server-only', () => ({}))
const jar = new Map<string, string>()
let requestHeaders = new Headers()
mock.module('next/headers', () => ({
  headers: async () => requestHeaders,
  cookies: async () => ({
    get: (name: string) => (jar.has(name) ? { value: jar.get(name) } : undefined),
    set: (name: string, value: string) => {
      cookieWrites.push(name)
      if (value) jar.set(name, value)
      else jar.delete(name)
    },
  }),
}))
process.env.GATEWAY_URL = 'http://gateway.test'
process.env.JWT_HS256_SECRET = 'segredo-de-teste-com-32-caracteres!'
delete process.env.JWT_JWKS_URL
const { getEnv } = await import('../src/lib/env')
const { createShell } = await import('../src/index')
const shell = createShell({ cookieBase: 'test_kids', audience: 'kids', serviceName: 'kids-test' })
const adultShell = createShell({
  cookieBase: 'test_adult',
  audience: 'adult',
  serviceName: 'adult-test',
})
const originalFetch = globalThis.fetch
const parentId = '11111111-1111-4111-8111-111111111111'
const profileId = '22222222-2222-4222-8222-222222222222'
const parentSession = '33333333-3333-4333-8333-333333333333'
const deviceId = '44444444-4444-4444-8444-444444444444'
const grantId = '55555555-5555-4555-8555-555555555555'
const studentSession = '77777777-7777-4777-8777-777777777777'
let valid = true
let requiresPin = false
let logoutFails = false
let validationUnavailable = false
let gatewayRejectsSignature = false
const cookieWrites: string[] = []
const calls: string[] = []
const sent = new Map<string, { headers: Headers; body: string | null }>()

async function token(
  kids?: Record<string, unknown>,
  child = false,
  extra: Record<string, unknown> = {},
) {
  const env = getEnv()
  let jwt = new SignJWT({
    email: 'parent@example.test',
    firstName: 'Responsável',
    lastName: 'Teste',
    role: 'customer',
    status: 'active',
    typ: 'access',
    ...(kids ? { kids } : {}),
    ...(child ? { pfl: { accountId: parentId, name: 'Ana' } } : {}),
    ...extra,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(child ? profileId : parentId)
    .setIssuedAt()
    .setExpirationTime('15m')
  if (env.JWT_ISSUER) jwt = jwt.setIssuer(env.JWT_ISSUER)
  if (env.JWT_AUDIENCE) jwt = jwt.setAudience(env.JWT_AUDIENCE)
  return jwt.sign(new TextEncoder().encode(env.JWT_HS256_SECRET))
}
// A claim adulta antiga do Kids (`kids.parent`) saiu no corte da área dos pais (camada 3): só
// aparece aqui para provar que não vale mais como sessão no Kids.
async function legacyParent() {
  jar.set(
    shell.cookies.accessCookie,
    await token({
      kind: 'parent',
      sessionId: parentSession,
      authenticatedAt: Math.floor(Date.now() / 1000),
    }),
  )
  jar.set(shell.cookies.refreshCookie, crypto.randomUUID())
  requestHeaders.set('x-sz-session', parentSession)
}
async function student() {
  jar.set(
    shell.cookies.accessCookie,
    await token({ kind: 'student', sessionId: studentSession, deviceId, grantId }, true),
  )
  jar.set(shell.cookies.refreshCookie, crypto.randomUUID())
  requestHeaders.set('x-sz-session', studentSession)
}

describe('sessão do crachá da escola (E5)', () => {
  test('não vira sessão nos apps: nem no Kids nem no Família', async () => {
    const access = await token(
      {
        kind: 'school',
        sessionId: parentSession,
        deviceId,
        institutionId: grantId,
        badgeId: '66666666-6666-4666-8666-666666666666',
      },
      false,
      { email: undefined, firstName: undefined, lastName: undefined },
    )
    expect((await shell.session.verifyAccessTokenLocally(access)).ok).toBe(false)
    expect((await adultShell.session.verifyAccessTokenLocally(access)).ok).toBe(false)
  })
})

describe('isolamento da identidade adulta', () => {
  test('conta ativa entra sem perfil e sem consultar autorização familiar', async () => {
    const access = await token()
    jar.set(adultShell.cookies.accessCookie, access)
    jar.set(adultShell.cookies.refreshCookie, crypto.randomUUID())
    expect((await adultShell.session.getSession())?.id).toBe(parentId)
    expect((await adultShell.session.verifyAccessTokenLocally(access)).ok).toBe(true)
    expect(calls).toEqual([])
  })
  test('preferência pública adulta exige a identidade da página e usa a conta, sem perfil familiar', async () => {
    const access = await token()
    jar.set(adultShell.cookies.accessCookie, access)
    jar.set(adultShell.cookies.refreshCookie, crypto.randomUUID())
    const preferences = { displayName: 'Criador adulto', publicEnabled: true, voiceEnabled: false }
    const request = (viewer?: string) =>
      new Request('http://adult.test/api/members/adult/profile', {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          ...(viewer ? { 'x-sz-viewer': viewer } : {}),
        },
        body: JSON.stringify(preferences),
      })
    expect((await adultShell.routes.adultProfile.PUT(request(profileId))).status).toBe(409)
    expect(calls).toEqual([])
    expect((await adultShell.routes.adultProfile.PUT(request(parentId))).status).toBe(200)
    expect(calls).toEqual(['/members/adult/profile'])
    expect(JSON.parse(sent.get('/members/adult/profile')?.body ?? '{}')).toEqual(preferences)
  })
  test('o gateway adulto recusa perfil Kids inclusive nas rotas que não renderizam página', async () => {
    jar.set(adultShell.cookies.accessCookie, await token(undefined, true))
    expect((await adultShell.gateway.gatewayFetch('/members/gamification/me')).status).toBe(401)
    expect(calls).toEqual([])
    jar.clear()
    expect((await adultShell.gateway.gatewayFetch('/members/gamification/me')).status).toBe(401)
    expect(calls).toEqual([])
  })
  test('a consulta de jogo público funciona sem cookie e não transmite a identidade de quem joga', async () => {
    for (const current of [shell, adultShell]) {
      jar.clear()
      calls.length = 0
      const playId = crypto.randomUUID()
      expect((await current.hub.resolveStudioPlay(playId)).status).toBe(200)
      expect(calls).toEqual([`/hub/internal/studio-play/${playId}`])
      expect(sent.get(`/hub/internal/studio-play/${playId}`)?.headers.has('authorization')).toBe(
        false,
      )
    }
  })
  test('cookie adulto recusa capacidades Kids, perfil legado e conta inativa', async () => {
    const tokens = [
      await token({ kind: 'parent', sessionId: parentSession, authenticatedAt: 1 }),
      await token({ kind: 'student', sessionId: crypto.randomUUID(), deviceId, grantId }, true),
      await token(undefined, true),
      await token(undefined, false, { status: 'inactive' }),
    ]
    for (const access of tokens) {
      jar.set(adultShell.cookies.accessCookie, access)
      jar.set(adultShell.cookies.refreshCookie, crypto.randomUUID())
      expect(await adultShell.session.getSession()).toBeNull()
      expect((await adultShell.session.verifyAccessTokenLocally(access)).ok).toBe(false)
    }
  })
})
function request(path: string, body: unknown) {
  return new Request(`http://kids.test/api/study/${path}`, {
    method: 'POST',
    headers: requestHeaders,
    body: JSON.stringify(body),
  })
}
beforeEach(() => {
  jar.clear()
  requestHeaders = new Headers({ 'content-type': 'application/json' })
  valid = true
  requiresPin = false
  logoutFails = false
  validationUnavailable = false
  gatewayRejectsSignature = false
  cookieWrites.length = 0
  calls.length = 0
  sent.clear()
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = new URL(input instanceof Request ? input.url : String(input)).pathname
      calls.push(path)
      sent.set(path, {
        headers: new Headers(init?.headers),
        body: typeof init?.body === 'string' ? init.body : null,
      })
      // O Gateway introspecta toda chamada Kids e devolve 503 quando o Auth não responde.
      if (path === '/auth/me' && validationUnavailable)
        return Response.json({ error: { code: 'AUTH_UNAVAILABLE' } }, { status: 503 })
      // Sessão de perfil: o Auth devolve só o próprio perfil, sem a ficha da conta.
      if (path === '/auth/me') {
        const bearer = new Headers(init?.headers).get('authorization') ?? ''
        const claims = JSON.parse(
          Buffer.from(bearer.split('.')[1] ?? 'e30', 'base64url').toString() || '{}',
        )
        return Response.json(
          claims.pfl
            ? {
                profile: {
                  id: profileId,
                  name: 'Ana',
                  avatarUrl: null,
                  whatsapp: null,
                  birthDate: '2016-05-01',
                  publicProfileEnabled: false,
                  sortOrder: 0,
                },
              }
            : { user: { id: parentId, email: 'parent@example.test' } },
        )
      }
      if (path === '/auth/kids/session/validate') {
        if (gatewayRejectsSignature)
          return Response.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
        if (validationUnavailable) return Response.json({}, { status: 503 })
        return valid
          ? Response.json({ valid })
          : Response.json({ error: { code: 'KIDS_SESSION_INVALID' } }, { status: 401 })
      }
      if (path === '/auth/logout') return Response.json({}, { status: logoutFails ? 503 : 200 })
      if (path === '/auth/kids/device')
        return Response.json({
          profiles: [
            {
              id: profileId,
              name: 'Ana',
              available: true,
              pinRequired: requiresPin,
              expiresAt: '2099-01-01',
              revoked: false,
            },
          ],
        })
      if (path === '/members/internal/device-avatars') return Response.json({ photos: {} })
      if (
        path === '/auth/kids/enter' &&
        requiresPin &&
        JSON.parse(String(init?.body)).pin !== '0404'
      )
        return Response.json({ error: { code: 'STUDY_PIN_INVALID' } }, { status: 403 })
      if (path === '/auth/kids/enter')
        return Response.json({
          tokens: {
            accessToken: 'new-access',
            refreshToken: 'new-refresh',
            tokenType: 'Bearer',
            expiresIn: 900,
            refreshExpiresIn: 3600,
          },
        })
      if (path === `/auth/profiles/${profileId}/select`)
        return Response.json({
          tokens: {
            accessToken: 'support-access',
            refreshToken: 'support-refresh',
            tokenType: 'Bearer',
            expiresIn: 900,
            refreshExpiresIn: 3600,
          },
        })
      return Response.json({ ok: true })
    }),
    { preconnect: originalFetch.preconnect },
  )
})
afterEach(() => {
  globalThis.fetch = originalFetch
})

describe('BFF Kids: autorização e entrega do aparelho', () => {
  test('preparar a entrada da criança não encerra sessão: só prepara o aparelho', async () => {
    await legacyParent()
    const previous = jar.get(shell.cookies.accessCookie)
    const response = await shell.routes.studyPrepare.POST()
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ ok: true })
    expect(calls).not.toContain('/auth/logout')
    expect(jar.get(shell.cookies.accessCookie)).toBe(previous)
    expect(await shell.study.getDeviceToken()).toHaveLength(43)
  })
  test('não aceita sessão legada nem a claim antiga do responsável e consulta revogação mesmo com JWT válido', async () => {
    expect((await shell.session.verifyAccessToken(await token())).ok).toBe(false)
    await legacyParent()
    expect(await shell.session.getSession()).toBeNull()
    await student()
    expect(await shell.session.getSession()).toMatchObject({ kids: { kind: 'student' } })
    valid = false
    expect(await shell.session.getSession()).toBeNull()
  })
  test('prepara o cookie antes do resgate e não o substitui numa repetição', async () => {
    const missing = await shell.routes.studyRedeem.POST(request('redeem', { code: 'ABCDE-FGHJK' }))
    expect(missing.status).toBe(409)
    expect(calls).not.toContain('/auth/kids/redeem')
    await shell.routes.studyPrepare.POST()
    const first = await shell.study.getDeviceToken()
    expect(first).toHaveLength(43)
    await shell.routes.studyPrepare.POST()
    expect(await shell.study.getDeviceToken()).toBe(first)
    expect(cookieWrites.filter((name) => name.endsWith('_device'))).toHaveLength(2)
    expect(jar.has(shell.cookies.accessCookie)).toBe(false)
  })
  test('PIN inválido não encerra a sessão infantil anterior e somente o acerto troca os cookies', async () => {
    await shell.routes.studyPrepare.POST()
    await student()
    const previous = jar.get(shell.cookies.accessCookie)
    requiresPin = true
    expect((await shell.routes.studyEnter.POST(request('enter', { profileId }))).status).toBe(403)
    expect(calls).not.toContain('/auth/kids/enter')
    expect(
      (await shell.routes.studyEnter.POST(request('enter', { profileId, pin: '12345' }))).status,
    ).toBe(400)
    expect(
      (await shell.routes.studyEnter.POST(request('enter', { profileId, pin: '1111' }))).status,
    ).toBe(403)
    expect(calls).not.toContain('/auth/logout')
    expect(jar.get(shell.cookies.accessCookie)).toBe(previous)
    expect(
      (await shell.routes.studyEnter.POST(request('enter', { profileId, pin: '0404' }))).status,
    ).toBe(200)
    expect(jar.get(shell.cookies.accessCookie)).toBe('new-access')
  })
  test('só entrega a sessão infantil depois de revogar a sessão adulta', async () => {
    await shell.routes.studyPrepare.POST()
    // Outra sessão (de um perfil) pode existir entre a preparação e a seleção do perfil.
    await student()
    const result = await shell.routes.studyEnter.POST(request('enter', { profileId }))
    expect(result.status).toBe(200)
    expect(calls.indexOf('/auth/logout')).toBeLessThan(calls.indexOf('/auth/kids/enter'))
    expect(jar.get(shell.cookies.accessCookie)).toBe('new-access')
    expect(await shell.study.getDeviceToken()).toHaveLength(43)
  })
  test('consulta de sessão distingue indisponibilidade de encerramento confirmado', async () => {
    await student()
    validationUnavailable = true
    expect((await shell.routes.studySession.GET()).status).toBe(503)
    calls.length = 0
    expect((await shell.gateway.gatewayFetch('/auth/me')).status).toBe(503)
    // Uma introspecção só, a do Gateway: o BFF não confere de novo antes de chamar.
    expect(calls).toEqual(['/auth/me'])
    const upload = await shell.media.requireUploadSession(
      new Request('http://kids.test/api/members/avatar/snapshot', {
        method: 'POST',
        headers: { 'sec-fetch-site': 'same-origin', 'x-sz-session': studentSession },
      }),
    )
    expect(upload instanceof Response && upload.status).toBe(503)
    const unavailable = await shell.session.getSession().then(
      () => null,
      (error: unknown) => error,
    )
    expect(unavailable instanceof Error).toBe(true)
    expect(jar.has(shell.cookies.accessCookie)).toBe(true)
    validationUnavailable = false
    valid = false
    const revoked = await shell.routes.studySession.GET()
    expect(revoked.status).toBe(200)
    expect(await revoked.json()).toEqual({ sessionId: null })
  })
  test('falha ao encerrar a sessão anterior impede emissão e mantém os cookies antigos', async () => {
    await shell.routes.studyPrepare.POST()
    await student()
    logoutFails = true
    const old = jar.get(shell.cookies.accessCookie)
    const result = await shell.routes.studyEnter.POST(request('enter', { profileId }))
    expect(result.status).toBe(503)
    expect(calls).not.toContain('/auth/kids/enter')
    expect(jar.get(shell.cookies.accessCookie)).toBe(old)
  })
  test('página antiga não grava depois de troca, inclusive upload local', async () => {
    await student()
    requestHeaders.set('x-sz-session', 'old-session')
    const result = await shell.gateway.gatewayFetch('/auth/profiles', {
      method: 'POST',
      body: { name: 'Ana' },
    })
    expect(result.status).toBe(409)
    expect(calls).not.toContain('/auth/profiles')
    jar.set(
      shell.cookies.accessCookie,
      await token({ kind: 'student', sessionId: crypto.randomUUID(), deviceId, grantId }, true),
    )
    const upload = await shell.media.requireUploadSession(
      new Request('http://kids.test/api/members/avatar/snapshot', {
        method: 'POST',
        headers: { 'sec-fetch-site': 'same-origin', 'x-sz-session': 'old-session' },
      }),
    )
    expect(upload).toBeInstanceOf(Response)
    if (upload instanceof Response) expect(upload.status).toBe(409)
  })
  test('criança não recebe lista de acessos da gestão', async () => {
    jar.set(
      shell.cookies.accessCookie,
      await token({ kind: 'student', sessionId: crypto.randomUUID(), deviceId, grantId }, true),
    )
    jar.set(shell.cookies.refreshCookie, crypto.randomUUID())
    const response = await shell.routes.studyGrants.GET(
      new Request(`http://kids.test/api/study/grants?profileId=${profileId}`),
    )
    expect(response.status).toBe(403)
    expect(calls).not.toContain('/auth/kids/grants/list')
  })
  test('conferência da sessão vai assinada como member-shell, sem o IP da criança', async () => {
    await student()
    requestHeaders.set('x-forwarded-for', '203.0.113.50')
    expect(await shell.session.getSession()).toMatchObject({ kids: { kind: 'student' } })
    const validate = sent.get('/auth/kids/session/validate')
    expect(validate?.headers.get('x-consumer-id')).toBe('member-shell')
    expect(validate?.headers.get('x-signature')).toMatch(/^t=\d+,v1=[0-9a-f]+$/)
    expect(validate?.headers.get('authorization')).toStartWith('Bearer ')
    expect(validate?.headers.get('x-forwarded-for')).toBeNull()
  })
  test('miniaturas pedem o teto por navegador sem mandar o segredo do aparelho', async () => {
    await shell.routes.studyPrepare.POST()
    const deviceToken = await shell.study.getDeviceToken()
    expect((await shell.routes.studyDevice.GET()).status).toBe(200)
    const body = JSON.parse(sent.get('/members/internal/device-avatars')?.body ?? '{}')
    const expected = new Bun.CryptoHasher('sha256')
      .update(`device-avatars:${deviceToken}`)
      .digest('hex')
    expect(body).toEqual({ profileIds: [profileId], rateLimitKey: expected })
    expect(JSON.stringify(body)).not.toContain(deviceToken ?? 'sem-token')
  })
  test('sair esquecendo um perfil só vale para o perfil da sessão atual', async () => {
    const sessionId = crypto.randomUUID()
    jar.set(
      shell.cookies.accessCookie,
      await token({ kind: 'student', sessionId, deviceId, grantId }, true),
    )
    jar.set(shell.cookies.refreshCookie, crypto.randomUUID())
    requestHeaders.set('x-sz-session', sessionId)
    await shell.routes.studyPrepare.POST()
    const sibling = '66666666-6666-4666-8666-666666666666'
    const refused = await shell.routes.studyLeave.POST(
      request('leave', { forgetProfileId: sibling }),
    )
    expect(refused.status).toBe(403)
    expect(await refused.json()).toEqual({ error: { code: 'PROFILE_MISMATCH' } })
    expect(calls).not.toContain('/auth/kids/disconnect')
    expect(calls).not.toContain('/auth/logout')
    const own = await shell.routes.studyLeave.POST(request('leave', { forgetProfileId: profileId }))
    expect(own.status).toBe(200)
    expect(JSON.parse(sent.get('/auth/kids/disconnect')?.body ?? '{}').profileId).toBe(profileId)
  })
  test('esquecer o navegador inteiro exige o responsável: nem a criança nem a claim antiga esquecem', async () => {
    const sessionId = crypto.randomUUID()
    jar.set(
      shell.cookies.accessCookie,
      await token({ kind: 'student', sessionId, deviceId, grantId }, true),
    )
    jar.set(shell.cookies.refreshCookie, crypto.randomUUID())
    requestHeaders.set('x-sz-session', sessionId)
    await shell.routes.studyPrepare.POST()
    const child = await shell.routes.studyForget.POST(request('forget', { confirm: true }))
    expect(child.status).toBe(403)
    expect(calls).not.toContain('/auth/kids/forget')
    expect(await shell.study.getDeviceToken()).toHaveLength(43)

    await legacyParent()
    const legacy = await shell.routes.studyForget.POST(request('forget', { confirm: true }))
    expect(legacy.status).toBe(403)
    expect(calls).not.toContain('/auth/kids/forget')
    expect(await shell.study.getDeviceToken()).toHaveLength(43)
  })
  test('a criança lê o próprio perfil pelo /auth/me, sem a lista da família', async () => {
    const sessionId = crypto.randomUUID()
    jar.set(
      shell.cookies.accessCookie,
      await token({ kind: 'student', sessionId, deviceId, grantId }, true),
    )
    jar.set(shell.cookies.refreshCookie, crypto.randomUUID())
    const mine = await shell.auth.getMyProfileReadonly()
    expect(mine).toEqual({
      status: 200,
      body: {
        profile: {
          id: profileId,
          name: 'Ana',
          avatarUrl: null,
          whatsapp: null,
          birthDate: '2016-05-01',
          publicProfileEnabled: false,
          sortOrder: 0,
        },
      },
    })
    expect(calls).not.toContain('/auth/profiles')
    await legacyParent()
    expect((await shell.auth.getMyProfileReadonly()).body.profile).toBeNull()
  })
  test('401 do Gateway (assinatura recusada) não desloga a criança: vira indisponível', async () => {
    await student()
    gatewayRejectsSignature = true
    const failure = await shell.session.getSession().then(
      () => null,
      (error: unknown) => error,
    )
    expect(failure instanceof Error).toBe(true)
    expect((await shell.routes.studySession.GET()).status).toBe(503)
    expect(jar.has(shell.cookies.accessCookie)).toBe(true)
  })
  test('seleção antiga fica fechada para a família e disponível somente ao suporte identificado', async () => {
    const ctx = { params: Promise.resolve({ id: profileId }) }
    await legacyParent()
    expect((await shell.routes.profileSelect.POST(request('select', {}), ctx)).status).toBe(410)
    jar.set(
      shell.cookies.accessCookie,
      await token({ kind: 'student', sessionId: crypto.randomUUID(), deviceId, grantId }, true),
    )
    expect((await shell.routes.profileSelect.POST(request('select', {}), ctx)).status).toBe(410)
    jar.set(
      shell.cookies.accessCookie,
      await token(undefined, false, {
        act: {
          sub: crypto.randomUUID(),
          email: 'support@example.com',
          name: 'Suporte',
          mode: 'readonly',
        },
      }),
    )
    const result = await shell.routes.profileSelect.POST(request('select', {}), ctx)
    expect(result.status).toBe(200)
    expect(jar.get(shell.cookies.accessCookie)).toBe('support-access')
    expect(calls).not.toContain('/auth/kids/grants')
    expect(await shell.study.getDeviceToken()).toBeNull()
  })
})

test('shell composto exporta autoedição do estudo com JWT/documento reais e não consulta propriedade financeira', async () => {
  const sid = crypto.randomUUID()
  const access = await token({ kind: 'student', sessionId: sid, deviceId, grantId }, true)
  jar.set(shell.cookies.accessCookie, access)
  jar.set(shell.cookies.refreshCookie, crypto.randomUUID())
  requestHeaders = new Headers({
    'x-sz-session': sid,
    'content-type': 'application/json',
    'sec-fetch-site': 'same-origin',
  })
  const transport = globalThis.fetch
  globalThis.fetch = new Proxy(transport, {
    async apply(target, receiver, args: Parameters<typeof transport>) {
      const [input, init] = args
      const path = new URL(input instanceof Request ? input.url : String(input)).pathname
      if (path !== '/auth/kids/profile/details') return Reflect.apply(target, receiver, args)
      calls.push(path)
      sent.set(path, {
        headers: new Headers(init?.headers),
        body: typeof init?.body === 'string' ? init.body : null,
      })
      if (init?.method === 'PATCH') {
        const command = JSON.parse(String(init.body))
        return Response.json({ profileId, requestId: command.requestId, detailsVersion: 8 })
      }
      return Response.json({
        profileId,
        detailsVersion: 7,
        authorizationVersion: 3,
        label: 'Ana',
        publicNickname: 'Ana',
        whatsapp: null,
        identityConfirmed: true,
      })
    },
  })
  const get = await shell.routes.learnerProfile.GET(
    new Request('http://kids.test/api/study/profile', { headers: requestHeaders }),
  )
  expect(get.status).toBe(200)
  expect(LearnerProfileDetailsSchema.parse(await get.json()).profileId).toBe(profileId)
  const command = {
    requestId: crypto.randomUUID(),
    expectedDetailsVersion: 7,
    expectedAuthorizationVersion: 3,
    changes: { whatsapp: '11999990000' },
  }
  const patch = await shell.routes.learnerProfile.PATCH(
    new Request('http://kids.test/api/study/profile', {
      method: 'PATCH',
      headers: requestHeaders,
      body: JSON.stringify(command),
    }),
  )
  expect(patch.status).toBe(200)
  expect(LearnerProfileDetailsReceiptSchema.parse(await patch.json()).requestId).toBe(
    command.requestId,
  )
  expect(sent.get('/auth/kids/profile/details')?.headers.get('authorization')).toBe(
    `Bearer ${access}`,
  )
  expect(calls).not.toContain('/auth/profiles')
  expect(calls).not.toContain('/auth/refresh')
  const before = calls.length
  expect(
    (await adultShell.routes.learnerProfile.GET(new Request('http://adult.test/api/study/profile')))
      .status,
  ).toBe(404)
  expect(calls.length).toBe(before)
})
