import { describe, expect, test } from 'bun:test'
import {
  INSTITUTION_LINKS_HEADER,
  parseInstitutionLinksHeader,
} from '@sistemazero/core/institutions'
import type { Principal } from '../../src/application/auth/auth-strategy.port'
import { createClaimsUserResolver } from '../../src/application/auth/claims-user-resolver'
import { createRequestTransformStage } from '../../src/application/pipeline/stages/request-transform.stage'
import type { RouteConfig } from '../../src/infrastructure/config/gateway-config.schema'
import {
  IDENTITY_HEADERS,
  injectIdentityHeaders,
  SENSITIVE_LOG_HEADERS,
} from '../../src/infrastructure/proxy/header-rules'
import { makeContext } from '../helpers'

/**
 * Vínculos com instituições na borda (Famílias e Escolas, lote 10): a claim `inst` do token vira
 * o cabeçalho de identidade `x-auth-institutions`, e o que o navegador mandar com esse nome é
 * descartado (está em `IDENTITY_HEADERS`).
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
const CLINICA = '22222222-2222-4222-8222-222222222222'
const FORJADO = `${ESCOLA}:escola:gestao`

const resolver = createClaimsUserResolver()
/** O contexto guarda o usuário como opcional (sem `null`), como o `user-resolution.stage`. */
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

describe('x-auth-institutions', () => {
  test('é cabeçalho de identidade com o nome do core (removido da entrada e redigido no log)', () => {
    expect(IDENTITY_HEADERS.institutions).toBe(INSTITUTION_LINKS_HEADER)
    expect(SENSITIVE_LOG_HEADERS.has(INSTITUTION_LINKS_HEADER)).toBe(true)
  })

  test('o resolver lê a claim inst (só o que está no formato)', async () => {
    const user = await resolver.resolve(
      jwt('conta-1', {
        ...account,
        inst: [
          { i: ESCOLA, k: 'escola', r: 'professor' },
          { i: 'x', k: 'escola', r: 'gestao' },
          { i: CLINICA, k: 'clinica', r: 'diretor' },
        ],
      }),
    )
    expect(user?.institutions).toEqual([{ i: ESCOLA, k: 'escola', r: 'professor' }])
    const none = await resolver.resolve(jwt('conta-2', account))
    expect(none?.institutions).toBeUndefined()
    // Claim quebrada não derruba a resolução do usuário.
    const broken = await resolver.resolve(jwt('conta-3', { ...account, inst: 'lixo' }))
    expect(broken?.id).toBe('conta-3')
    expect(broken?.institutions).toBeUndefined()
  })

  test('o aluno do Kids (token mínimo) também leva o vínculo da criança', async () => {
    const user = await resolver.resolve(
      jwt('perfil-1', {
        role: 'customer',
        status: 'active',
        kids: {
          kind: 'student',
          sessionId: '33333333-3333-4333-8333-333333333333',
          deviceId: '44444444-4444-4444-8444-444444444444',
          grantId: '55555555-5555-4555-8555-555555555555',
        },
        pfl: { accountId: 'conta-1', nickname: 'Bia' },
        inst: [{ i: ESCOLA, k: 'escola', r: 'aluno', g: 'ef6' }],
      }),
    )
    expect(user?.kidsContext).toBe('student')
    expect(user?.institutions).toEqual([{ i: ESCOLA, k: 'escola', r: 'aluno', g: 'ef6' }])
    const headers = new Headers()
    if (user) injectIdentityHeaders(headers, user)
    expect(headers.get(INSTITUTION_LINKS_HEADER)).toBe(`${ESCOLA}:escola:aluno:ef6`)
  })

  test('o da claim chega ao serviço; o do navegador é descartado', async () => {
    const ctx = makeContext({ headers: { [INSTITUTION_LINKS_HEADER]: FORJADO } })
    ctx.route = route()
    ctx.user = await resolveUser(
      jwt('conta-1', {
        ...account,
        inst: [
          { i: CLINICA, k: 'clinica', r: 'profissional' },
          { i: ESCOLA, k: 'escola', r: 'aluno', g: 'em2' },
        ],
      }),
    )
    await createRequestTransformStage({ getTransformers: () => [] }).run(ctx)
    const sent = ctx.upstreamHeaders.get(INSTITUTION_LINKS_HEADER)
    expect(sent).toBe(`${CLINICA}:clinica:profissional,${ESCOLA}:escola:aluno:em2`)
    expect(parseInstitutionLinksHeader(sent)).toHaveLength(2)
  })

  test('sem vínculo, o cabeçalho não chega, nem o forjado (também em passthrough e sem usuário)', async () => {
    const withUser = makeContext({ headers: { [INSTITUTION_LINKS_HEADER]: FORJADO } })
    withUser.route = route()
    withUser.user = await resolveUser(jwt('conta-1', account))
    await createRequestTransformStage({ getTransformers: () => [] }).run(withUser)
    expect(withUser.upstreamHeaders.get(INSTITUTION_LINKS_HEADER)).toBeNull()

    for (const upstreamAuth of [undefined, 'passthrough' as const]) {
      const anonymous = makeContext({ headers: { [INSTITUTION_LINKS_HEADER]: FORJADO } })
      anonymous.route = route(upstreamAuth ? { upstreamAuth } : {})
      await createRequestTransformStage({ getTransformers: () => [] }).run(anonymous)
      expect(anonymous.upstreamHeaders.get(INSTITUTION_LINKS_HEADER)).toBeNull()
    }

    // Chamada entre serviços (HMAC) não tem usuário nem vínculo.
    const hmac = makeContext({ headers: { [INSTITUTION_LINKS_HEADER]: FORJADO } })
    hmac.route = route()
    hmac.principal = { kind: 'hmac', subject: 'institutions' }
    hmac.user = await resolveUser(hmac.principal)
    await createRequestTransformStage({ getTransformers: () => [] }).run(hmac)
    expect(hmac.upstreamHeaders.get(INSTITUTION_LINKS_HEADER)).toBeNull()
  })
})
