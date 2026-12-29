import { describe, expect, test } from 'bun:test'
import { SESSION_APP_HEADER } from '@sistemazero/core/security'
import type { Principal } from '../../src/application/auth/auth-strategy.port'
import { createClaimsUserResolver } from '../../src/application/auth/claims-user-resolver'
import { createRequestTransformStage } from '../../src/application/pipeline/stages/request-transform.stage'
import type { RouteConfig } from '../../src/infrastructure/config/gateway-config.schema'
import {
  IDENTITY_HEADERS,
  SENSITIVE_LOG_HEADERS,
} from '../../src/infrastructure/proxy/header-rules'
import { makeContext } from '../helpers'

/**
 * Jornada única (J4b): o app da sessão vem só do token verificado. O contexto manda sobre a claim
 * (Kids e perfil são do Kids), token antigo vale como Família e o cabeçalho que o navegador mandar
 * é descartado.
 */
const resolver = createClaimsUserResolver()
const resolveUser = async (principal: Principal) => (await resolver.resolve(principal)) ?? undefined
const account = {
  email: 'professora@example.com',
  firstName: 'Ana',
  lastName: 'Souza',
  role: 'customer',
  status: 'active',
}
const jwt = (subject: string, claims: Record<string, unknown>): Principal => ({
  kind: 'jwt',
  subject,
  claims,
})
const KIDS_STUDENT = {
  kind: 'student',
  sessionId: '33333333-3333-4333-8333-333333333333',
  deviceId: '66666666-6666-4666-8666-666666666666',
  grantId: '77777777-7777-4777-8777-777777777777',
}

function route(partial: Partial<RouteConfig> = {}) {
  const config = {
    id: 'r',
    methods: ['GET'],
    pathPattern: '/x',
    service: 's',
    upstreamGroup: 'default',
    auth: 'public',
    transforms: [],
    stripPrefix: false,
    ...partial,
  } as RouteConfig
  return { route: config, params: {}, version: 'v1' }
}

async function sentApp(principal: Principal | null, forged = 'escola') {
  const ctx = makeContext({ headers: { [SESSION_APP_HEADER]: forged } })
  ctx.route = route()
  if (principal) {
    ctx.principal = principal
    ctx.user = await resolveUser(principal)
  }
  await createRequestTransformStage({ getTransformers: () => [] }).run(ctx)
  return ctx.upstreamHeaders.get(SESSION_APP_HEADER)
}

describe('x-auth-app (J4b)', () => {
  test('é cabeçalho de identidade (removido da entrada e redigido no log)', () => {
    expect(IDENTITY_HEADERS.app).toBe(SESSION_APP_HEADER)
    expect(SENSITIVE_LOG_HEADERS.has(SESSION_APP_HEADER)).toBe(true)
  })

  test('o app vem da claim na sessão regular e o token antigo vale como Família', async () => {
    expect(await sentApp(jwt('conta-1', { ...account, app: 'escola' }), 'familia')).toBe('escola')
    expect(await sentApp(jwt('conta-1', account))).toBe('familia')
    // Claim fora da lista (ou `kids` sem o contexto Kids) não vale.
    expect(await sentApp(jwt('conta-1', { ...account, app: 'kids' }))).toBe('familia')
    expect(await sentApp(jwt('conta-1', { ...account, app: 'outro' }))).toBe('familia')
  })

  test('sessão Kids e de perfil são do Kids, mesmo com outra claim', async () => {
    expect(
      await sentApp(
        jwt('perfil-1', {
          ...account,
          kids: KIDS_STUDENT,
          pfl: { accountId: 'conta-1' },
          app: 'escola',
        }),
      ),
    ).toBe('kids')
    expect(
      await sentApp(jwt('perfil-1', { ...account, pfl: { accountId: 'conta-1' }, app: 'escola' })),
    ).toBe('kids')
  })

  test('desktop, chamada entre serviços e visitante não levam o app, nem o forjado', async () => {
    const desktop = {
      app: 'marketing',
      deviceId: '44444444-4444-4444-8444-444444444444',
      sessionId: '55555555-5555-4555-8555-555555555555',
    }
    expect(await sentApp(jwt('conta-1', { ...account, desktop }))).toBeNull()
    expect(await sentApp({ kind: 'hmac', subject: 'institutions' })).toBeNull()
    expect(await sentApp(null)).toBeNull()
  })
})
