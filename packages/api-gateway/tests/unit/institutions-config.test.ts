import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { canonicalHmacMessage, type KidsSessionClaim, signHmac } from '@sistemazero/core/security'
import { SignJWT } from 'jose'
import realConfig from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { type Application, createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import {
  INSTITUTIONS_CONSUMER_ROUTE_IDS,
  institutionsGatewayFromEnv,
} from '../../src/infrastructure/config/institutions-routes'
import { loadGatewayConfig } from '../../src/infrastructure/config/load-gateway-config'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { fakeForwarder } from '../helpers'

const TOKEN = 'institutions-internal-qa-token'
const AUTH_TOKEN = 'auth-internal-qa-token-16'
const HMAC_SECRET = 'institutions-hmac-qa-secret'
const resilience = { timeoutMs: 15_000 }
const env = {
  INSTITUTIONS_URL: 'http://institutions.local:3016',
  INSTITUTIONS_INTERNAL_TOKEN: TOKEN,
  INSTITUTIONS_HMAC_SECRET: HMAC_SECRET,
  NODE_ENV: 'production',
}
const authTransforms = [
  { type: 'header-inject' as const, options: { headers: { 'x-internal-token': AUTH_TOKEN } } },
]
const base = '/institutions/admin/institutions'
const ID = '11111111-1111-4111-8111-111111111111'
const CONVITE = '22222222-2222-4222-8222-222222222222'
const TOKEN_DO_CONVITE = 'a'.repeat(43)
const VINCULO = '33333333-3333-4333-8333-333333333333'
const inscricoes = '/institutions/enrollments'
const INSCRICAO = '44444444-4444-4444-8444-444444444444'
// Lote 17: o token interno do hub (a sincronização do mural e a moderação da instituição).
const HUB_TOKEN = 'hub-internal-qa-token-16'
const hubTransforms = [
  { type: 'header-inject' as const, options: { headers: { 'x-internal-token': HUB_TOKEN } } },
]
// Lote 18: o token interno do members (os conjuntos e as evidências para a tarefa e o plano).
const MEMBERS_TOKEN = 'members-internal-qa-token-16'
const membersTransforms = [
  { type: 'header-inject' as const, options: { headers: { 'x-internal-token': MEMBERS_TOKEN } } },
]
const TAREFA = '66666666-6666-4666-8666-666666666666'

function montar() {
  const montado = institutionsGatewayFromEnv(env, resilience, () => {}, {
    authTransforms,
    hubTransforms,
    membersTransforms,
  })
  if (!montado) throw new Error('com a URL e o token o serviço deveria existir')
  return montado
}

function registroComReais() {
  const montado = montar()
  return new RouteRegistry(
    [...realConfig.routes, ...montado.routes].map((r) => routeConfigSchema.parse(r)),
  )
}

describe('Instituições no gateway', () => {
  test('sem INSTITUTIONS_URL o gateway não ganha serviço, rota nem consumidor', () => {
    // A config real só é conferida sem a variável no ambiente (um `.env` local pode ligá-la).
    if (!process.env.INSTITUTIONS_URL) {
      expect(realConfig.services.institutions).toBeUndefined()
      expect(realConfig.routes.some((r) => r.pathPattern.startsWith('/institutions'))).toBe(false)
      expect(realConfig.routes.some((r) => r.service === 'institutions')).toBe(false)
      expect(realConfig.routes.some((r) => r.pathPattern.includes('institution-links'))).toBe(false)
      expect(realConfig.consumers?.some((c) => c.id === 'institutions')).toBe(false)
    }
    expect(institutionsGatewayFromEnv({}, resilience)).toBeUndefined()
    expect(institutionsGatewayFromEnv({ INSTITUTIONS_URL: '   ' }, resilience)).toBeUndefined()
    // Só o segredo, sem a URL: nada (o consumidor também depende do serviço).
    expect(
      institutionsGatewayFromEnv({ INSTITUTIONS_HMAC_SECRET: HMAC_SECRET }, resilience),
    ).toBeUndefined()
  })

  test('URL inválida ou produção sem o token desligam só estas rotas, com aviso', () => {
    const avisos: string[] = []
    const avisar = (mensagem: string) => avisos.push(mensagem)
    expect(
      institutionsGatewayFromEnv({ ...env, INSTITUTIONS_URL: 'nao-e-url' }, resilience, avisar),
    ).toBeUndefined()
    expect(
      institutionsGatewayFromEnv({ ...env, INSTITUTIONS_INTERNAL_TOKEN: '' }, resilience, avisar),
    ).toBeUndefined()
    expect(
      institutionsGatewayFromEnv(
        { ...env, INSTITUTIONS_INTERNAL_TOKEN: 'curto' },
        resilience,
        avisar,
      ),
    ).toBeUndefined()
    expect(
      institutionsGatewayFromEnv(
        { ...env, INSTITUTIONS_URL: 'http://localhost:3016' },
        resilience,
        avisar,
      ),
    ).toBeUndefined()
    expect(avisos).toHaveLength(4)
    // Fora de produção, sem o token, a rota existe mas não injeta nada (dev local).
    const dev = institutionsGatewayFromEnv(
      { INSTITUTIONS_URL: env.INSTITUTIONS_URL },
      resilience,
      avisar,
    )
    expect(dev?.routes.every((r) => r.transforms?.length === 0)).toBe(true)
    expect(dev?.consumer).toBeUndefined()
  })

  test('as variáveis nunca são obrigatórias em produção nem derrubam o boot', () => {
    // Produção sem nada: a lista do que falta não cita as variáveis novas.
    let mensagem = ''
    try {
      loadEnv({ NODE_ENV: 'production', TRUST_PROXY: 'true' })
    } catch (erro) {
      mensagem = String(erro)
    }
    expect(mensagem).toContain('METRICS_TOKEN')
    expect(mensagem).not.toContain('INSTITUTIONS')
    // Token ou segredo curto não derrubam a borda: só desligam o que dependem deles.
    expect(loadEnv({ INSTITUTIONS_INTERNAL_TOKEN: 'curto' }).INSTITUTIONS_INTERNAL_TOKEN).toBe(
      'curto',
    )
    expect(loadEnv({ INSTITUTIONS_INTERNAL_TOKEN: TOKEN }).INSTITUTIONS_INTERNAL_TOKEN).toBe(TOKEN)
    expect(loadEnv({ INSTITUTIONS_HMAC_SECRET: 'curto' }).INSTITUTIONS_HMAC_SECRET).toBe('curto')
  })

  test('o consumidor institutions só existe com o segredo e só alcança as rotas dele', () => {
    const { consumer } = montar()
    expect(consumer).toEqual({
      id: 'institutions',
      hmacSecret: HMAC_SECRET,
      allowedCidrs: ['0.0.0.0/0', '::/0'],
      allowedRouteIds: [
        'auth-internal-institution-link-sources-apply',
        'auth-internal-institution-links-check',
        'auth-internal-profiles-create',
        'auth-internal-profiles-ownership',
        'messaging-send',
        'members-webhook-grant-manual',
        'members-internal-code-plan-payers',
        'hub-internal-institution-wall-sync',
        'members-internal-lesson-sets-list',
        'members-internal-lesson-set-get',
        'members-internal-lesson-evidence',
        'auth-internal-profiles-ages',
        'members-internal-journey-levels',
      ],
    })
    // Toda rota da lista existe (as cinco daqui e o envio do Messaging da config real).
    const ids = new Set([...realConfig.routes, ...montar().routes].map((r) => r.id))
    expect(INSTITUTIONS_CONSUMER_ROUTE_IDS.filter((id) => !ids.has(id))).toEqual([])

    const avisos: string[] = []
    const curto = institutionsGatewayFromEnv(
      { ...env, INSTITUTIONS_HMAC_SECRET: 'curto' },
      resilience,
      (m) => avisos.push(m),
    )
    expect(curto?.consumer).toBeUndefined()
    expect(curto?.routes.length).toBe(montar().routes.length)
    const ausente = institutionsGatewayFromEnv(
      { ...env, INSTITUTIONS_HMAC_SECRET: undefined },
      resilience,
      (m) => avisos.push(m),
    )
    expect(ausente?.consumer).toBeUndefined()
    expect(avisos).toHaveLength(2)
    const cidrs = institutionsGatewayFromEnv(
      { ...env, INSTITUTIONS_ALLOWED_CIDRS: ' fd00::/8 , 10.0.0.0/8 ' },
      resilience,
      () => {},
    )
    expect(cidrs?.consumer?.allowedCidrs).toEqual(['fd00::/8', '10.0.0.0/8'])
  })

  test('com a URL, a config valida e cada rota resolve com o papel certo', async () => {
    const montado = montar()
    expect(montado.service.upstreamGroups.default).toEqual([
      { url: env.INSTITUTIONS_URL, healthCheckPath: '/readyz' },
    ])
    // A config do serviço sozinha passa pelas mesmas validações do boot...
    await loadGatewayConfig(loadEnv({ JWT_HS256_SECRET: 'j'.repeat(40) }), {
      services: {
        institutions: montado.service,
        auth: { name: 'auth', upstreamGroups: { default: [{ url: 'http://auth.local' }] } },
        // Lote 16: a contagem das famílias pagantes pelo código mora no módulo e vai ao members.
        members: {
          name: 'members',
          upstreamGroups: { default: [{ url: 'http://members.local' }] },
        },
        // Lote 17: a sincronização do mural e a moderação da instituição vão ao hub.
        hub: { name: 'hub', upstreamGroups: { default: [{ url: 'http://hub.local' }] } },
      },
      routes: montado.routes,
      consumers: montado.consumer ? [montado.consumer] : [],
    })
    // ...e, junto das rotas reais, não colide com nenhuma delas.
    const ids = new Set(realConfig.routes.map((r) => r.id))
    expect(montado.routes.filter((r) => ids.has(r.id))).toEqual([])
    const registry = registroComReais()
    const equipe = [...TEAM_ROLES]
    const admins = [...TEAM_ADMIN_ROLES]
    const esperado = [
      ['GET', base, 'institutions-admin-list', equipe, false],
      ['GET', `${base}/${ID}`, 'institutions-admin-get', equipe, false],
      ['POST', base, 'institutions-admin-create', admins, true],
      ['PATCH', `${base}/${ID}`, 'institutions-admin-update', admins, true],
      ['POST', `${base}/${ID}/codes`, 'institutions-admin-codes-create', admins, true],
      ['POST', `${base}/${ID}/entries`, 'institutions-admin-entries-create', equipe, true],
      ['GET', `${base}/${ID}/people`, 'institutions-admin-people-list', equipe, false],
      ['POST', `${base}/${ID}/invitations`, 'institutions-admin-invitations-create', admins, true],
      [
        'POST',
        `${base}/${ID}/invitations/${CONVITE}/resend`,
        'institutions-admin-invitations-resend',
        admins,
        true,
      ],
      [
        'POST',
        `${base}/${ID}/invitations/${CONVITE}/revoke`,
        'institutions-admin-invitations-revoke',
        admins,
        true,
      ],
    ] as const
    for (const [metodo, caminho, id, papeis, escrita] of esperado) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ roles: [...papeis], statuses: ['active'] })
      expect(rota?.rateLimit?.by).toBe('principal')
      expect(rota?.transforms).toEqual([
        { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
      ])
      if (escrita) {
        expect(rota?.audit).toBeDefined()
        expect(rota?.maxBodyBytes).toBe(16 * 1024)
      } else {
        expect(rota?.audit).toBeUndefined()
      }
    }
    for (const [metodo, caminho] of [
      ['DELETE', `${base}/${ID}`],
      ['PUT', `${base}/${ID}`],
      ['GET', `${base}/${ID}/codes`],
      ['GET', `${base}/${ID}/entries`],
      ['PATCH', base],
      ['GET', `${base}/${ID}/invitations`],
      ['DELETE', `${base}/${ID}/invitations/${CONVITE}`],
      ['GET', `${base}/${ID}/invitations/${CONVITE}/resend`],
      ['POST', '/institutions/invitations'],
      ['GET', '/institutions/invitations/accept/x'],
      ['PUT', '/institutions/invitations/accept'],
    ] as const)
      expect(registry.resolve(metodo, caminho, 'v1')).toBeUndefined()
  })

  test('o convite pelo link: consulta pública por POST com limite por IP e aceite com trilha', () => {
    const registry = registroComReais()
    const publica = registry.resolve('POST', '/institutions/invitations/lookup', 'v1')
    expect(publica?.route).toMatchObject({
      id: 'institutions-invitation-lookup',
      service: 'institutions',
      auth: 'public',
      maxBodyBytes: 4 * 1024,
      rateLimit: { max: 20, by: 'ip' },
      transforms: [{ type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } }],
    })
    expect(publica?.route.authorize).toBeUndefined()
    // O token não vai mais no caminho: a consulta por GET deixou de existir.
    expect(
      registry.resolve('GET', `/institutions/invitations/${TOKEN_DO_CONVITE}`, 'v1'),
    ).toBeUndefined()
    expect(registry.resolve('GET', '/institutions/invitations/lookup', 'v1')).toBeUndefined()
    const aceite = registry.resolve('POST', '/institutions/invitations/accept', 'v1')?.route
    expect(aceite).toMatchObject({
      id: 'institutions-invitation-accept',
      service: 'institutions',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      maxBodyBytes: 4 * 1024,
      rateLimit: { max: 10, by: 'principal' },
    })
    expect(aceite?.authorize?.roles).toBeUndefined()
    expect(aceite?.audit).toBeDefined()
  })

  test('as rotas internas de vínculo do auth: HMAC só do institutions, token interno do auth', () => {
    const registry = registroComReais()
    for (const [metodo, caminho, id] of [
      [
        'POST',
        '/auth/internal/institution-link-sources/apply',
        'auth-internal-institution-link-sources-apply',
      ],
      ['GET', '/auth/internal/institution-links/check', 'auth-internal-institution-links-check'],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('auth')
      expect(rota?.auth).toEqual({
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      })
      expect(rota?.authorize).toBeUndefined()
      expect(rota?.transforms).toEqual(authTransforms)
      expect(rota?.rateLimit?.by).toBe('principal')
    }
    for (const [metodo, caminho] of [
      ['GET', '/auth/internal/institution-links'],
      ['DELETE', `/auth/internal/institution-links/${VINCULO}`],
      ['GET', `/auth/internal/institution-links/${VINCULO}/end`],
      ['POST', '/auth/internal/institution-links/check'],
    ] as const)
      expect(registry.resolve(metodo, caminho, 'v1')).toBeUndefined()
    // O envio do Messaging que o consumidor usa não restringe consumidores (o allowedRouteIds do
    // consumidor é que o limita).
    const envio = registry.resolve('POST', '/messaging/send', 'v1')?.route
    expect(envio?.id).toBe('messaging-send')
    expect(envio?.auth).toMatchObject({ strategies: ['hmac'] })
    expect((envio?.auth as { allowedConsumers?: string[] }).allowedConsumers).toBeUndefined()
  })

  test('lote 14: a inscrição pelo código, cada rota com a auth, o limite e o corpo do contrato', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const publica = registry.resolve('POST', '/institutions/codes/lookup', 'v1')?.route
    expect(publica).toMatchObject({
      id: 'institutions-code-lookup',
      service: 'institutions',
      auth: 'public',
      maxBodyBytes: 4 * 1024,
      rateLimit: { max: 20, by: 'ip' },
      transforms: tokenInterno,
    })
    const familia = [
      ['GET', `${inscricoes}/options`, 'institutions-enrollment-options', 120, undefined, false],
      ['GET', inscricoes, 'institutions-enrollment-list', 120, undefined, false],
      ['POST', inscricoes, 'institutions-enrollment-create', 20, 8 * 1024, true],
      ['GET', `${inscricoes}/${INSCRICAO}`, 'institutions-enrollment-get', 120, undefined, false],
      ['POST', `${inscricoes}/${INSCRICAO}/child`, 'institutions-enrollment-child', 20, 4096, true],
      ['POST', `${inscricoes}/${INSCRICAO}/end`, 'institutions-enrollment-end', 10, 4096, true],
    ] as const
    for (const [metodo, caminho, id, max, corpo, escrita] of familia) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.rateLimit).toMatchObject({ max, by: 'principal' })
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.maxBodyBytes).toBe(corpo)
      if (escrita) {
        expect(rota?.audit).toBeDefined()
        expect(rota?.timeoutMs).toBe(15_000)
      } else {
        expect(rota?.audit).toBeUndefined()
      }
    }
    const doFunil = [
      ['/institutions/internal/codes/lookup', 'institutions-internal-code-lookup', 3000, undefined],
      [
        '/institutions/internal/enrollments/check',
        'institutions-internal-enrollment-check',
        1200,
        undefined,
      ],
      [
        '/institutions/internal/enrollments/confirm',
        'institutions-internal-enrollment-confirm',
        600,
        20_000,
      ],
    ] as const
    for (const [caminho, id, max, prazo] of doFunil) {
      const rota = registry.resolve('POST', caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.auth).toEqual({
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      })
      expect(rota?.authorize).toBeUndefined()
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.maxBodyBytes).toBe(4 * 1024)
      expect(rota?.rateLimit).toMatchObject({ max, by: 'principal' })
      expect(rota?.timeoutMs).toBe(prazo)
    }
    for (const [caminho, id, max] of [
      ['/auth/internal/profiles', 'auth-internal-profiles-create', 120],
      ['/auth/internal/profiles/ownership', 'auth-internal-profiles-ownership', 300],
    ] as const) {
      const rota = registry.resolve('POST', caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('auth')
      expect(rota?.auth).toEqual({
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      })
      expect(rota?.transforms).toEqual(authTransforms)
      expect(rota?.maxBodyBytes).toBe(4 * 1024)
      expect(rota?.rateLimit).toMatchObject({ max, by: 'principal' })
    }
    // O que não existe: outros métodos, a consulta por GET (o código vai no corpo) e o resto.
    for (const [metodo, caminho] of [
      ['GET', '/institutions/codes/lookup'],
      ['GET', `/institutions/codes/${'GIRASSOL-CRIAR'}`],
      ['PATCH', `${inscricoes}/${INSCRICAO}`],
      ['DELETE', `${inscricoes}/${INSCRICAO}`],
      ['GET', `${inscricoes}/${INSCRICAO}/child`],
      ['POST', `${inscricoes}/options`],
      ['GET', '/institutions/internal/enrollments/check'],
      ['GET', '/auth/internal/profiles'],
      ['GET', '/auth/internal/profiles/ownership'],
    ] as const) {
      const id = registry.resolve(metodo, caminho, 'v1')?.route.id ?? ''
      expect({ metodo, caminho, novo: /^institutions-|^auth-internal-profiles-/.test(id) }).toEqual(
        {
          metodo,
          caminho,
          novo: false,
        },
      )
    }
  })

  test('lote 14: as colisões resolvem para a rota certa', () => {
    const registry = registroComReais()
    // O literal `options` vence o `:id` no GET.
    expect(registry.resolve('GET', `${inscricoes}/options`, 'v1')?.route.id).toBe(
      'institutions-enrollment-options',
    )
    expect(registry.resolve('GET', `${inscricoes}/${INSCRICAO}`, 'v1')?.route.id).toBe(
      'institutions-enrollment-get',
    )
    // POST exato e os POST de `/:id/child|end` não se confundem.
    expect(registry.resolve('POST', inscricoes, 'v1')?.route.id).toBe(
      'institutions-enrollment-create',
    )
    expect(registry.resolve('POST', `${inscricoes}/${INSCRICAO}/end`, 'v1')?.route.id).toBe(
      'institutions-enrollment-end',
    )
    // `/auth/internal/profiles` (POST exato) não colide com o perfil público (GET) nem com o dono.
    expect(
      registry.resolve('GET', `/auth/internal/profiles/${INSCRICAO}/public`, 'v1')?.route.id,
    ).toBe('auth-internal-profile-public')
    expect(registry.resolve('POST', '/auth/internal/profiles/ownership', 'v1')?.route.id).toBe(
      'auth-internal-profiles-ownership',
    )
    expect(registry.resolve('POST', '/auth/internal/profiles', 'v1')?.route.id).toBe(
      'auth-internal-profiles-create',
    )
  })

  test('sem telas de instituição: a inscrição pelo código (lote 14) fica fora do Kids', () => {
    const responsavel: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 }
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    for (const [metodo, caminho] of [
      // O que a inscrição abria ao responsável até 03/12/2026.
      ['GET', `${inscricoes}/options`],
      ['GET', inscricoes],
      ['POST', inscricoes],
      ['GET', `${inscricoes}/${INSCRICAO}`],
      ['POST', `${inscricoes}/${INSCRICAO}/child`],
      ['POST', `${inscricoes}/${INSCRICAO}/end`],
      // O que já era fechado.
      ['POST', `${inscricoes}/options`],
      ['GET', `${inscricoes}/${INSCRICAO}/child`],
      ['DELETE', `${inscricoes}/${INSCRICAO}`],
      ['POST', `${inscricoes}/nao-e-uuid/end`],
      ['POST', '/institutions/codes/lookup'],
      ['POST', '/institutions/internal/codes/lookup'],
      ['POST', '/institutions/internal/enrollments/check'],
      ['POST', '/institutions/internal/enrollments/confirm'],
      ['POST', '/auth/internal/profiles'],
      ['POST', '/auth/internal/profiles/ownership'],
      ['GET', `${inscricoes}x`],
    ] as const) {
      expect(kidsMayAccess(responsavel, caminho, metodo, 'pai')).toBe(false)
      expect(kidsMayAccess(aluno, caminho, metodo, 'crianca')).toBe(false)
    }
  })

  test('lote 15: a elegibilidade ao código é HMAC só do funil, com o token interno e corpo pequeno', () => {
    const registry = registroComReais()
    const caminho = '/institutions/internal/families/code-plan-eligibility'
    const rota = registry.resolve('POST', caminho, 'v1')?.route
    expect(rota).toMatchObject({
      id: 'institutions-internal-code-plan-eligibility',
      service: 'institutions',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      transforms: [{ type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } }],
      maxBodyBytes: 4 * 1024,
      rateLimit: { max: 1200, by: 'principal' },
    })
    expect(rota?.authorize).toBeUndefined()
    expect(rota?.audit).toBeUndefined()
    // Só o POST; o consumidor institutions não alcança (fora do `allowedRouteIds` dele).
    for (const metodo of ['GET', 'PUT', 'DELETE'] as const)
      expect(registry.resolve(metodo, caminho, 'v1')).toBeUndefined()
    const consumerRoutes: readonly string[] = INSTITUTIONS_CONSUMER_ROUTE_IDS
    expect(consumerRoutes.includes('institutions-internal-code-plan-eligibility')).toBe(false)
    // Sem INSTITUTIONS_URL a rota não existe (produção: elegibilidade "desconhecida"). A config
    // real só é conferida sem a variável no ambiente (um `.env` local pode ligá-la).
    if (!process.env.INSTITUTIONS_URL)
      expect(realConfig.routes.some((r) => r.pathPattern === caminho)).toBe(false)
    // O responsável e o aluno do Kids nunca alcançam (é S2S).
    const responsavel: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 }
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    expect(kidsMayAccess(responsavel, caminho, 'POST', 'pai')).toBe(false)
    expect(kidsMayAccess(aluno, caminho, 'POST', 'crianca')).toBe(false)
  })

  test('lote 16: as rotas da cortesia, cada uma com a auth, o limite e o corpo do contrato', () => {
    const membersTransforms = [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': 'm'.repeat(20) } },
      },
    ]
    const montado = institutionsGatewayFromEnv(env, resilience, () => {}, {
      authTransforms,
      membersTransforms,
    })
    if (!montado) throw new Error('com a URL e o token o serviço deveria existir')
    const registry = new RouteRegistry(
      [...realConfig.routes, ...montado.routes].map((r) => routeConfigSchema.parse(r)),
    )
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const COURTESY = '55555555-5555-4555-8555-555555555555'
    const equipe = [...TEAM_ROLES]
    const admins = [...TEAM_ADMIN_ROLES]
    // A equipe: leitura da equipe, escrita só admin (com trilha e 16 KB).
    for (const [metodo, caminho, id, papeis, max, prazo] of [
      ['GET', `${base}/${ID}/courtesy`, 'institutions-admin-courtesy-get', equipe, 120, undefined],
      [
        'POST',
        `${base}/${ID}/courtesies`,
        'institutions-admin-courtesy-indicate',
        admins,
        60,
        15_000,
      ],
      [
        'POST',
        `${base}/${ID}/courtesies/${COURTESY}/cancel`,
        'institutions-admin-courtesy-cancel',
        admins,
        60,
        undefined,
      ],
      [
        'POST',
        `${base}/${ID}/courtesies/${COURTESY}/stop`,
        'institutions-admin-courtesy-stop',
        admins,
        60,
        undefined,
      ],
      [
        'POST',
        `${base}/${ID}/courtesy/recount`,
        'institutions-admin-courtesy-recount',
        admins,
        10,
        30_000,
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ roles: [...papeis], statuses: ['active'] })
      expect(rota?.rateLimit).toMatchObject({ max, by: 'principal' })
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.timeoutMs).toBe(prazo)
      if (metodo === 'POST') {
        expect(rota?.audit).toBeDefined()
        expect(rota?.maxBodyBytes).toBe(16 * 1024)
      } else expect(rota?.audit).toBeUndefined()
    }
    // O espaço da instituição e o aceite da família: qualquer conta ativa (o serviço confere o
    // vínculo e a sessão), sem papel na borda.
    const espaco = `/institutions/space/${ID}`
    for (const [metodo, caminho, id, max, corpo, prazo] of [
      ['GET', `${espaco}/courtesy`, 'institutions-space-courtesy-get', 120, undefined, undefined],
      ['POST', `${espaco}/courtesies`, 'institutions-space-courtesy-indicate', 10, 4096, 15_000],
      [
        'POST',
        `${espaco}/courtesies/${COURTESY}/cancel`,
        'institutions-space-courtesy-cancel',
        20,
        4096,
        15_000,
      ],
      [
        'POST',
        `${espaco}/courtesies/${COURTESY}/stop`,
        'institutions-space-courtesy-stop',
        20,
        4096,
        15_000,
      ],
      [
        'POST',
        `${inscricoes}/${INSCRICAO}/courtesy`,
        'institutions-enrollment-courtesy',
        10,
        4096,
        25_000,
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.rateLimit).toMatchObject({ max, by: 'principal' })
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.maxBodyBytes).toBe(corpo)
      expect(rota?.timeoutMs).toBe(prazo)
      if (metodo === 'POST') expect(rota?.audit).toBeDefined()
      else expect(rota?.audit).toBeUndefined()
    }
    // A contagem dos pagantes no members: HMAC só do institutions, com o token do members.
    const pagantes = registry.resolve(
      'POST',
      '/members/internal/families/code-plan-payers',
      'v1',
    )?.route
    expect(pagantes).toMatchObject({
      id: 'members-internal-code-plan-payers',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      },
      maxBodyBytes: 32 * 1024,
      rateLimit: { max: 300, by: 'principal' },
    })
    expect(pagantes?.transforms).toEqual(membersTransforms)
    expect(pagantes?.authorize).toBeUndefined()
    // Sem INSTITUTIONS_URL, nada novo aparece (a config real só é conferida sem a variável).
    if (!process.env.INSTITUTIONS_URL) {
      for (const caminho of ['/institutions/space', '/members/internal/families/code-plan-payers'])
        expect(realConfig.routes.some((r) => r.pathPattern.startsWith(caminho))).toBe(false)
    }
  })

  test('sem telas de instituição: a cortesia (lote 16) e o espaço da instituição ficam fora do Kids', () => {
    const responsavel: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 }
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    const aceite = `${inscricoes}/${INSCRICAO}/courtesy`
    for (const [metodo, caminho] of [
      // O aceite da cortesia era do responsável até 03/12/2026.
      ['POST', aceite],
      ['GET', aceite],
      ['POST', `${inscricoes}/nao-e-uuid/courtesy`],
      ['GET', `/institutions/space/${ID}/courtesy`],
      ['POST', `/institutions/space/${ID}/courtesies`],
      ['POST', `/institutions/space/${ID}/courtesies/${INSCRICAO}/stop`],
      ['GET', `${base}/${ID}/courtesy`],
      ['POST', `${base}/${ID}/courtesy/recount`],
      ['POST', '/members/internal/families/code-plan-payers'],
    ] as const) {
      expect({ metodo, caminho, pai: kidsMayAccess(responsavel, caminho, metodo, 'pai') }).toEqual({
        metodo,
        caminho,
        pai: false,
      })
      expect(kidsMayAccess(aluno, caminho, metodo, 'crianca')).toBe(false)
    }
  })

  test('lote 17: as rotas do mural, cada uma com a auth, o limite e o corpo do contrato', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const equipe = [...TEAM_ROLES]
    const admins = [...TEAM_ADMIN_ROLES]
    // O bloco "Mural" da equipe: leitura da equipe; ligar e desligar só admin, com trilha.
    const lerEquipe = registry.resolve('GET', `${base}/${ID}/mural`, 'v1')?.route
    expect(lerEquipe).toMatchObject({
      id: 'institutions-admin-mural-get',
      service: 'institutions',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { roles: equipe, statuses: ['active'] },
      rateLimit: { max: 120, by: 'principal' },
      transforms: tokenInterno,
    })
    expect(lerEquipe?.audit).toBeUndefined()
    const mudarEquipe = registry.resolve('POST', `${base}/${ID}/mural`, 'v1')?.route
    expect(mudarEquipe).toMatchObject({
      id: 'institutions-admin-mural-set',
      service: 'institutions',
      authorize: { roles: admins, statuses: ['active'] },
      maxBodyBytes: 4 * 1024,
      transforms: tokenInterno,
    })
    expect(mudarEquipe?.audit).toBeDefined()
    // O espaço (a coordenação da clínica) e a autorização da família: conta ativa, sem papel.
    for (const [metodo, caminho, id, max, corpo, prazo] of [
      [
        'GET',
        `/institutions/space/${ID}/mural`,
        'institutions-space-mural-get',
        120,
        undefined,
        undefined,
      ],
      ['POST', `/institutions/space/${ID}/mural`, 'institutions-space-mural-set', 10, 4096, 15_000],
      [
        'POST',
        `${inscricoes}/${INSCRICAO}/mural`,
        'institutions-enrollment-mural',
        10,
        4096,
        15_000,
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.rateLimit).toMatchObject({ max, by: 'principal' })
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.maxBodyBytes).toBe(corpo)
      expect(rota?.timeoutMs).toBe(prazo)
      if (metodo === 'POST') expect(rota?.audit).toBeDefined()
      else expect(rota?.audit).toBeUndefined()
    }
    // A sincronização: PUT, HMAC só do institutions, o token interno do HUB, 64 KB.
    const sync = registry.resolve('PUT', `/hub/internal/institution-walls/${ID}`, 'v1')?.route
    expect(sync).toMatchObject({
      id: 'hub-internal-institution-wall-sync',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      },
      maxBodyBytes: 64 * 1024,
      rateLimit: { max: 600, by: 'principal' },
    })
    expect(sync?.transforms).toEqual(hubTransforms)
    expect(sync?.authorize).toBeUndefined()
    expect(INSTITUTIONS_CONSUMER_ROUTE_IDS).toContain('hub-internal-institution-wall-sync')
    // A moderação da instituição no hub: JWT de conta ativa SEM papel (o hub confere o vínculo),
    // 4 KB, 60/min, trilha, o token interno do hub.
    for (const [caminho, id] of [
      [`/hub/institution/${ID}/threads/${INSCRICAO}/hide`, 'hub-institution-thread-hide'],
      [`/hub/institution/${ID}/comments/${INSCRICAO}/hide`, 'hub-institution-comment-hide'],
    ] as const) {
      const rota = registry.resolve('POST', caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('hub')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.maxBodyBytes).toBe(4 * 1024)
      expect(rota?.rateLimit).toMatchObject({ max: 60, by: 'principal' })
      expect(rota?.transforms).toEqual(hubTransforms)
      expect(rota?.audit).toBeDefined()
    }
    // Nada a mais: sem GET da sincronização, sem apagar nem aprovar pela instituição.
    for (const [metodo, caminho] of [
      ['GET', `/hub/internal/institution-walls/${ID}`],
      ['POST', `/hub/internal/institution-walls/${ID}`],
      ['POST', `/hub/institution/${ID}/threads/${INSCRICAO}/delete`],
      ['POST', `/hub/institution/${ID}/comments/${INSCRICAO}/approve`],
      ['GET', `/hub/institution/${ID}/threads/${INSCRICAO}/hide`],
      ['GET', `${inscricoes}/${INSCRICAO}/mural`],
    ] as const)
      expect(registry.resolve(metodo, caminho, 'v1')).toBeUndefined()
    // Sem o token do hub (chamada antiga, sem o 4º argumento), as rotas do hub não injetam nada.
    const semHub = institutionsGatewayFromEnv(env, resilience, () => {}, { authTransforms })
    for (const rota of semHub?.routes ?? [])
      if (rota.service === 'hub') expect(rota.transforms).toEqual([])
    // Sem INSTITUTIONS_URL, nada novo aparece (a config real só é conferida sem a variável).
    if (!process.env.INSTITUTIONS_URL) {
      for (const caminho of ['/hub/internal/institution-walls', '/hub/institution/'])
        expect(realConfig.routes.some((r) => r.pathPattern.startsWith(caminho))).toBe(false)
      expect(realConfig.routes.some((r) => r.pathPattern.endsWith('/mural'))).toBe(false)
    }
  })

  test('sem telas de instituição: o mural (lote 17) fica fora do Kids; a criança não modera nem sincroniza', () => {
    const responsavel: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 }
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    const autorizar = `${inscricoes}/${INSCRICAO}/mural`
    for (const [metodo, caminho] of [
      // A autorização do mural era do responsável até 03/12/2026.
      ['POST', autorizar],
      ['GET', autorizar],
      ['POST', `${inscricoes}/nao-e-uuid/mural`],
      ['GET', `/institutions/space/${ID}/mural`],
      ['POST', `/institutions/space/${ID}/mural`],
      ['GET', `${base}/${ID}/mural`],
      ['POST', `${base}/${ID}/mural`],
      ['PUT', `/hub/internal/institution-walls/${ID}`],
      ['POST', `/hub/institution/${ID}/threads/${INSCRICAO}/hide`],
      ['POST', `/hub/institution/${ID}/comments/${INSCRICAO}/hide`],
      ['POST', `/HUB/Institution/${ID}/threads/${INSCRICAO}/hide`],
      ['POST', `/hub//institution/${ID}/threads/${INSCRICAO}/hide`],
      ['POST', `/hub/%69nstitution/${ID}/threads/${INSCRICAO}/hide`],
    ] as const) {
      expect({ metodo, caminho, pai: kidsMayAccess(responsavel, caminho, metodo, 'pai') }).toEqual({
        metodo,
        caminho,
        pai: false,
      })
      expect({
        metodo,
        caminho,
        crianca: kidsMayAccess(aluno, caminho, metodo, 'crianca'),
      }).toEqual({ metodo, caminho, crianca: false })
    }
  })

  test('lote 18: as rotas da tarefa e do plano, cada uma com a auth, o limite, o corpo e o prazo', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const espaco = `/institutions/space/${ID}/assignments`
    // O espaço: qualquer conta ativa chega (o serviço confere o vínculo do cabeçalho), sem papel
    // na borda. As opções e o detalhe chamam o members (15 s); criar, passar e encerrar, o auth e
    // o members (20 s).
    for (const [metodo, caminho, id, max, corpo, prazo] of [
      [
        'GET',
        `${espaco}/options`,
        'institutions-space-assignments-options',
        120,
        undefined,
        15_000,
      ],
      ['GET', espaco, 'institutions-space-assignments-list', 120, undefined, undefined],
      ['GET', `${espaco}/${TAREFA}`, 'institutions-space-assignment-get', 120, undefined, 15_000],
      ['POST', espaco, 'institutions-space-assignment-create', 20, 8 * 1024, 20_000],
      ['PATCH', `${espaco}/${TAREFA}`, 'institutions-space-assignment-update', 20, 4096, 20_000],
      ['POST', `${espaco}/${TAREFA}/pass`, 'institutions-space-assignment-pass', 20, 4096, 20_000],
      ['POST', `${espaco}/${TAREFA}/end`, 'institutions-space-assignment-end', 20, 4096, 20_000],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.rateLimit).toMatchObject({ max, windowMs: 60_000, by: 'principal' })
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.maxBodyBytes).toBe(corpo)
      expect(rota?.timeoutMs).toBe(prazo)
      if (metodo === 'GET') expect(rota?.audit).toBeUndefined()
      else expect(rota?.audit).toBeDefined()
    }
    // O literal `options` vence o `:assignmentId`; o id da tarefa chega como parâmetro.
    expect(registry.resolve('GET', `${espaco}/${TAREFA}`, 'v1')?.params.assignmentId).toBe(TAREFA)
    // A equipe: só a lista do bloco "Tarefas e planos", leitura da equipe, sem trilha.
    const equipe = registry.resolve('GET', `${base}/${ID}/assignments`, 'v1')?.route
    expect(equipe).toMatchObject({
      id: 'institutions-admin-assignments-get',
      service: 'institutions',
      auth: { required: true, strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      rateLimit: { max: 120, by: 'principal' },
      transforms: tokenInterno,
    })
    expect(equipe?.audit).toBeUndefined()
    expect(equipe?.timeoutMs).toBeUndefined()
    // As leituras internas do members: HMAC só do institutions, o token interno do MEMBERS.
    for (const [metodo, caminho, id, max, corpo, prazo] of [
      [
        'GET',
        '/members/internal/lesson-sets',
        'members-internal-lesson-sets-list',
        300,
        undefined,
        undefined,
      ],
      [
        'GET',
        `/members/internal/lesson-sets/${ID}`,
        'members-internal-lesson-set-get',
        300,
        undefined,
        undefined,
      ],
      [
        'POST',
        '/members/internal/lesson-evidence',
        'members-internal-lesson-evidence',
        600,
        16 * 1024,
        10_000,
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('members')
      expect(rota?.auth).toEqual({
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      })
      expect(rota?.authorize).toBeUndefined()
      expect(rota?.transforms).toEqual(membersTransforms)
      expect(rota?.rateLimit).toMatchObject({ max, windowMs: 60_000, by: 'principal' })
      expect(rota?.maxBodyBytes).toBe(corpo)
      expect(rota?.timeoutMs).toBe(prazo)
      expect(rota?.audit).toBeUndefined()
      expect(INSTITUTIONS_CONSUMER_ROUTE_IDS).toContain(id)
    }
    // Nada a mais: sem apagar, sem trocar por PUT, sem ler pass/end, sem escrever nos conjuntos
    // pela interna, sem ler as evidências por GET, sem escrever pela rota da equipe.
    for (const [metodo, caminho] of [
      ['DELETE', `${espaco}/${TAREFA}`],
      ['PUT', `${espaco}/${TAREFA}`],
      ['GET', `${espaco}/${TAREFA}/pass`],
      ['GET', `${espaco}/${TAREFA}/end`],
      ['POST', `${espaco}/options`],
      ['PATCH', espaco],
      ['POST', `${base}/${ID}/assignments`],
      ['POST', '/members/internal/lesson-sets'],
      ['PATCH', `/members/internal/lesson-sets/${ID}`],
      ['GET', '/members/internal/lesson-evidence'],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
    // Sem o token do members (chamada antiga, sem o argumento), as internas não injetam nada.
    const semMembers = institutionsGatewayFromEnv(env, resilience, () => {}, { authTransforms })
    for (const rota of semMembers?.routes ?? [])
      if (rota.service === 'members') expect(rota.transforms).toEqual([])
    // Sem INSTITUTIONS_URL, nada novo aparece (a config real só é conferida sem a variável); a
    // autoria dos conjuntos é da config real e existe sempre.
    if (!process.env.INSTITUTIONS_URL) {
      for (const caminho of ['/members/internal/lesson-sets', '/members/internal/lesson-evidence'])
        expect(realConfig.routes.some((r) => r.pathPattern.startsWith(caminho))).toBe(false)
      // A distribuição de tarefas da equipe também se chama "assignments", no Helpdesk.
      // O gate desta integração pertence às tarefas pedagógicas do serviço Institutions.
      // A atribuição da equipe do Atendimento pertence a outro serviço.
      expect(
        realConfig.routes.some(
          (r) => r.service === 'institutions' && r.pathPattern.includes('/assignments'),
        ),
      ).toBe(false)
    }
    expect(realConfig.routes.map((r) => r.id)).toEqual(
      expect.arrayContaining(['members-admin-lesson-sets-read', 'members-admin-lesson-sets-write']),
    )
  })

  test('lote 18: o aluno e o responsável não alcançam a tarefa, o plano nem os conjuntos', () => {
    const responsavel: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 }
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    const espaco = `/institutions/space/${ID}/assignments`
    for (const [metodo, caminho] of [
      ['GET', espaco],
      ['POST', espaco],
      ['GET', `${espaco}/options`],
      ['GET', `${espaco}/${TAREFA}`],
      ['PATCH', `${espaco}/${TAREFA}`],
      ['POST', `${espaco}/${TAREFA}/pass`],
      ['POST', `${espaco}/${TAREFA}/end`],
      ['GET', `${base}/${ID}/assignments`],
      ['GET', '/members/internal/lesson-sets'],
      ['GET', `/members/internal/lesson-sets/${ID}`],
      ['POST', '/members/internal/lesson-evidence'],
    ] as const) {
      expect({ metodo, caminho, pai: kidsMayAccess(responsavel, caminho, metodo, 'pai') }).toEqual({
        metodo,
        caminho,
        pai: false,
      })
      expect({
        metodo,
        caminho,
        crianca: kidsMayAccess(aluno, caminho, metodo, 'crianca'),
      }).toEqual({ metodo, caminho, crianca: false })
    }
  })

  test('lote 19: as rotas da área, cada uma com a auth, o limite, o corpo e o prazo', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const espaco = `/institutions/space/${ID}`
    const PERFIL = '77777777-7777-4777-8777-777777777777'
    // O espaço: qualquer conta ativa chega (o serviço confere o vínculo, o convite aceito e, nas
    // escritas, o vínculo de novo no auth), sem papel na borda.
    for (const [metodo, caminho, id, max, corpo, prazo] of [
      ['GET', '/institutions/space', 'institutions-space-list', 120, undefined, undefined],
      ['GET', espaco, 'institutions-space-get', 120, undefined, undefined],
      ['GET', `${espaco}/overview`, 'institutions-space-overview', 120, undefined, 15_000],
      ['GET', `${espaco}/children`, 'institutions-space-children', 120, undefined, 15_000],
      [
        'GET',
        `${espaco}/children/${PERFIL}`,
        'institutions-space-child-get',
        120,
        undefined,
        15_000,
      ],
      [
        'GET',
        `${espaco}/professionals`,
        'institutions-space-professionals',
        120,
        undefined,
        undefined,
      ],
      ['POST', `${espaco}/invitations`, 'institutions-space-invitations-create', 10, 4096, 15_000],
      [
        'POST',
        `${espaco}/invitations/${CONVITE}/resend`,
        'institutions-space-invitations-resend',
        10,
        4096,
        15_000,
      ],
      [
        'POST',
        `${espaco}/invitations/${CONVITE}/revoke`,
        'institutions-space-invitations-revoke',
        20,
        4096,
        15_000,
      ],
      [
        'POST',
        `${espaco}/enrollments/${INSCRICAO}/professional`,
        'institutions-space-enrollment-professional',
        20,
        4096,
        15_000,
      ],
      [
        'POST',
        `${espaco}/enrollments/${INSCRICAO}/end`,
        'institutions-space-enrollment-end',
        10,
        4096,
        15_000,
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.rateLimit).toMatchObject({ max, windowMs: 60_000, by: 'principal' })
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.maxBodyBytes).toBe(corpo)
      expect(rota?.timeoutMs).toBe(prazo)
      if (metodo === 'GET') expect(rota?.audit).toBeUndefined()
      else expect(rota?.audit).toBeDefined()
    }
    expect(registry.resolve('GET', `${espaco}/children/${PERFIL}`, 'v1')?.params.profileId).toBe(
      PERFIL,
    )
    // A criança e a família: conta ativa, sem papel, 10 s (as evidências no members).
    for (const [caminho, id] of [
      ['/institutions/me/plans', 'institutions-child-plans'],
      [`${inscricoes}/${INSCRICAO}/follow-up`, 'institutions-enrollment-follow-up'],
    ] as const) {
      const rota = registry.resolve('GET', caminho, 'v1')?.route
      expect({ caminho, id: rota?.id }).toEqual({ caminho, id })
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.timeoutMs).toBe(10_000)
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.audit).toBeUndefined()
    }
    // As internas: HMAC só do institutions; a idade com o token do auth, o posto com o do members.
    const idades = registry.resolve('POST', '/auth/internal/profiles/ages', 'v1')?.route
    expect(idades).toMatchObject({
      id: 'auth-internal-profiles-ages',
      service: 'auth',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      },
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4 * 1024,
      transforms: authTransforms,
    })
    const postos = registry.resolve('POST', '/members/internal/journey-levels', 'v1')?.route
    expect(postos).toMatchObject({
      id: 'members-internal-journey-levels',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      },
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4 * 1024,
      transforms: membersTransforms,
    })
    const readRouteIds: readonly (typeof INSTITUTIONS_CONSUMER_ROUTE_IDS)[number][] = [
      'auth-internal-profiles-ages',
      'members-internal-journey-levels',
    ]
    for (const id of readRouteIds) expect(INSTITUTIONS_CONSUMER_ROUTE_IDS).toContain(id)
    // A rota das evidências não muda (o corpo novo cabe nos 16 KB; o limite do agregado fica).
    expect(
      registry.resolve('POST', '/members/internal/lesson-evidence', 'v1')?.route,
    ).toMatchObject({ maxBodyBytes: 16 * 1024, rateLimit: { max: 600 } })
    // Nada a mais.
    for (const [metodo, caminho] of [
      ['POST', '/institutions/space'],
      ['POST', espaco],
      ['POST', `${espaco}/overview`],
      ['POST', `${espaco}/children`],
      ['DELETE', `${espaco}/children/${PERFIL}`],
      ['GET', `${espaco}/invitations`],
      ['GET', `${espaco}/enrollments/${INSCRICAO}/end`],
      ['POST', '/institutions/me/plans'],
      ['POST', `${inscricoes}/${INSCRICAO}/follow-up`],
      ['GET', '/auth/internal/profiles/ages'],
      ['GET', '/members/internal/journey-levels'],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
    // Sem INSTITUTIONS_URL, nada novo aparece (a config real só é conferida sem a variável).
    if (!process.env.INSTITUTIONS_URL) {
      for (const caminho of [
        '/institutions/space',
        '/institutions/me/plans',
        '/auth/internal/profiles/ages',
        '/members/internal/journey-levels',
      ])
        expect(realConfig.routes.some((r) => r.pathPattern.startsWith(caminho))).toBe(false)
    }
  })

  test('sem telas de instituição: o acompanhamento e o cartão do plano (lote 19) ficam fora do Kids', () => {
    const responsavel: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 }
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    const espaco = `/institutions/space/${ID}`
    const followUp = `${inscricoes}/${INSCRICAO}/follow-up`
    for (const [metodo, caminho] of [
      // O acompanhamento era do responsável até 03/12/2026.
      ['GET', followUp],
      ['GET', '/institutions/me/plans'],
      ['POST', followUp],
      ['GET', '/institutions/space'],
      ['GET', espaco],
      ['GET', `${espaco}/children`],
      ['POST', `${espaco}/enrollments/${INSCRICAO}/end`],
    ] as const)
      expect({ metodo, caminho, pai: kidsMayAccess(responsavel, caminho, metodo, 'pai') }).toEqual({
        metodo,
        caminho,
        pai: false,
      })
    for (const [metodo, caminho] of [
      // O cartão do plano era da criança até 03/12/2026.
      ['GET', '/institutions/me/plans'],
      ['POST', '/institutions/me/plans'],
      ['GET', followUp],
      ['GET', '/institutions/space'],
      ['GET', espaco],
      ['GET', `${espaco}/overview`],
      ['GET', '/auth/internal/profiles/ages'],
      ['POST', '/members/internal/journey-levels'],
    ] as const)
      expect({
        metodo,
        caminho,
        crianca: kidsMayAccess(aluno, caminho, metodo, 'crianca'),
      }).toEqual({ metodo, caminho, crianca: false })
  })

  test('o Kids nunca alcança as rotas das instituições, nem o convite', () => {
    const responsavel: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 }
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    for (const caminho of [
      base,
      `${base}/${ID}`,
      `${base}/${ID}/entries`,
      `${base}/${ID}/people`,
      `${base}/${ID}/invitations`,
      '/institutions/invitations/lookup',
      '/institutions/invitations/accept',
      '/auth/internal/institution-link-sources/apply',
    ]) {
      for (const metodo of ['GET', 'POST']) {
        expect(kidsMayAccess(responsavel, caminho, metodo, 'pai')).toBe(false)
        expect(kidsMayAccess(aluno, caminho, metodo, 'crianca')).toBe(false)
      }
    }
  })
})

describe('Instituições na requisição', () => {
  const SECRET = 'institutions-hs256-qa-secret-32bytes!!'
  const ISSUER = 'sistemazero-auth'
  const AUDIENCE = 'sistemazero'
  const OUTRO_CONSUMIDOR = 'outro-consumidor-hmac-qa'
  const FUNIL_SEGREDO = 'funnel-hmac-qa-segredo-16'
  let app: Application
  let encaminhado: { path: string; headers: Headers; url: string } | undefined

  function assinar(role: string, extra: Record<string, unknown> = {}): Promise<string> {
    return new SignJWT({
      email: 'equipe@example.com',
      firstName: 'Equipe',
      lastName: 'Teste',
      role,
      status: 'active',
      ...extra,
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(`user-${role}`)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(new TextEncoder().encode(SECRET))
  }

  async function pedir(
    metodo: string,
    caminho: string,
    role?: string,
    extra: Record<string, unknown> = {},
  ) {
    encaminhado = undefined
    const headers: Record<string, string> = { 'x-internal-token': 'forjado-pelo-cliente' }
    if (role) headers.authorization = `Bearer ${await assinar(role, extra)}`
    if (metodo !== 'GET') headers['content-type'] = 'application/json'
    return app.handle(
      new Request(`http://gw.local${caminho}`, {
        method: metodo,
        headers,
        body: metodo === 'GET' ? undefined : JSON.stringify({ motivo: 'conferência' }),
      }),
    )
  }

  /** Chamada assinada por um consumidor HMAC, como o cliente do serviço faz. */
  function assinado(
    consumidor: string,
    segredo: string,
    caminho: string,
    corpo: string,
    metodo = 'POST',
    idempotencyKey?: string,
  ) {
    encaminhado = undefined
    const ts = Math.floor(Date.now() / 1000)
    const assinatura = signHmac(
      segredo,
      canonicalHmacMessage({ method: metodo, path: caminho, idempotencyKey, body: corpo }),
      ts,
    )
    const headers: Record<string, string> = {
      'content-type': 'application/json',
      'x-consumer-id': consumidor,
      'x-signature': `t=${ts},v1=${assinatura}`,
      // O IP do cliente vem do X-Forwarded-For (TRUST_PROXY): o consumidor confere a faixa.
      'x-forwarded-for': '203.0.113.7',
    }
    if (idempotencyKey) headers['idempotency-key'] = idempotencyKey
    return app.handle(
      new Request(`http://gw.local${caminho}`, {
        method: metodo,
        headers,
        body: metodo === 'GET' ? undefined : corpo,
      }),
    )
  }

  beforeAll(async () => {
    const montado = montar()
    const envio = realConfig.routes.find((r) => r.id === 'messaging-send')
    const comprador = realConfig.routes.find((r) => r.id === 'auth-internal-ensure-buyer')
    if (!envio || !comprador) throw new Error('rotas reais ausentes')
    app = await createApplication(
      loadEnv({
        JWT_HS256_SECRET: SECRET,
        JWT_ISSUER: ISSUER,
        JWT_AUDIENCE: AUDIENCE,
        LOG_LEVEL: 'error',
        TRUST_PROXY: 'true',
        TRUSTED_PROXY_HOPS: '1',
      }),
      {
        rawConfig: {
          services: {
            institutions: montado.service,
            auth: { name: 'auth', upstreamGroups: { default: [{ url: 'http://auth.local' }] } },
            messaging: {
              name: 'messaging',
              upstreamGroups: { default: [{ url: 'http://messaging.local' }] },
            },
            members: {
              name: 'members',
              upstreamGroups: { default: [{ url: 'http://members.local' }] },
            },
            hub: { name: 'hub', upstreamGroups: { default: [{ url: 'http://hub.local' }] } },
          },
          routes: [
            ...montado.routes,
            { ...envio, transforms: [] },
            { ...comprador, transforms: [] },
          ],
          consumers: [
            ...(montado.consumer ? [montado.consumer] : []),
            { id: 'outro', hmacSecret: OUTRO_CONSUMIDOR },
            { id: 'funnel', hmacSecret: FUNIL_SEGREDO },
          ],
        },
        forwarder: fakeForwarder((req) => {
          encaminhado = { path: req.path, headers: req.headers, url: req.target.baseUrl }
          return new Response('{}', { headers: { 'content-type': 'application/json' } })
        }),
      },
    )
  })

  afterAll(async () => {
    await app.stop().catch(() => {})
  })

  test('a equipe lê e registra entrada; o token interno é o do gateway, nunca o do cliente', async () => {
    for (const [metodo, caminho] of [
      ['GET', base],
      ['GET', `${base}/${ID}`],
      ['POST', `${base}/${ID}/entries`],
      ['GET', `${base}/${ID}/people`],
    ] as const) {
      const res = await pedir(metodo, caminho, 'staff')
      expect(res.status).toBe(200)
      expect(encaminhado?.path).toBe(caminho)
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
      expect(encaminhado?.headers.get('x-auth-user-role')).toBe('staff')
    }
  })

  test('cadastrar, editar, gerar código e mexer em convites é só do admin', async () => {
    for (const [metodo, caminho] of [
      ['POST', base],
      ['PATCH', `${base}/${ID}`],
      ['POST', `${base}/${ID}/codes`],
      ['POST', `${base}/${ID}/invitations`],
      ['POST', `${base}/${ID}/invitations/${CONVITE}/resend`],
      ['POST', `${base}/${ID}/invitations/${CONVITE}/revoke`],
    ] as const) {
      expect((await pedir(metodo, caminho, 'staff')).status).toBe(403)
      expect(encaminhado).toBeUndefined()
      expect((await pedir(metodo, caminho, 'admin')).status).toBe(200)
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
    }
  })

  test('cliente comum e quem não está logado não passam nas rotas da equipe', async () => {
    expect((await pedir('GET', base, 'customer')).status).toBe(403)
    expect((await pedir('GET', base)).status).toBe(401)
    expect(encaminhado).toBeUndefined()
  })

  test('a consulta pública passa sem login e sem identidade; o aceite pede conta ativa', async () => {
    const publica = await pedir('POST', '/institutions/invitations/lookup')
    expect(publica.status).toBe(200)
    expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
    expect(encaminhado?.headers.get('x-auth-user-id')).toBeNull()

    expect((await pedir('POST', '/institutions/invitations/accept')).status).toBe(401)
    expect(encaminhado).toBeUndefined()
    const aceite = await pedir('POST', '/institutions/invitations/accept', 'customer')
    expect(aceite.status).toBe(200)
    expect(encaminhado?.headers.get('x-auth-user-email')).toBe('equipe@example.com')
    expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)

    // A sessão do Kids é recusada na borda, antes de ir ao Auth.
    const kids = await pedir('POST', '/institutions/invitations/accept', 'customer', {
      kids: { kind: 'parent', sessionId: crypto.randomUUID(), authenticatedAt: 1 },
    })
    expect(kids.status).toBe(403)
    expect(encaminhado).toBeUndefined()
  })

  test('o consumidor institutions grava no auth e manda e-mail; outro consumidor não grava', async () => {
    const corpo = JSON.stringify({ subjectId: ID })
    const gravar = await assinado(
      'institutions',
      HMAC_SECRET,
      '/auth/internal/institution-link-sources/apply',
      corpo,
    )
    expect(gravar.status).toBe(200)
    expect(encaminhado?.url).toBe('http://auth.local')
    expect(encaminhado?.headers.get('x-internal-token')).toBe(AUTH_TOKEN)
    expect(encaminhado?.headers.get('x-consumer-id')).toBe('institutions')

    const encerrar = await assinado(
      'institutions',
      HMAC_SECRET,
      '/auth/internal/institution-link-sources/apply',
      '{}',
    )
    expect(encerrar.status).toBe(200)

    const email = await assinado(
      'institutions',
      HMAC_SECRET,
      '/messaging/send',
      JSON.stringify({ channel: 'email' }),
      'POST',
      'institutions-staff-invite:x:y',
    )
    expect(email.status).toBe(200)
    expect(encaminhado?.url).toBe('http://messaging.local')
    expect(encaminhado?.headers.get('x-consumer-id')).toBe('institutions')

    const outro = await assinado(
      'outro',
      OUTRO_CONSUMIDOR,
      '/auth/internal/institution-link-sources/apply',
      corpo,
    )
    expect(outro.status).toBe(403)
    expect(encaminhado).toBeUndefined()

    // Fora da lista dele, o consumidor institutions não passa (uma rota HMAC aberta a qualquer
    // consumidor, como o ensure-buyer); outro consumidor passa ali.
    const comprador = JSON.stringify({ email: 'x@y.com' })
    expect(
      (await assinado('institutions', HMAC_SECRET, '/auth/internal/ensure-buyer', comprador))
        .status,
    ).toBe(403)
    expect(encaminhado).toBeUndefined()
    expect(
      (await assinado('outro', OUTRO_CONSUMIDOR, '/auth/internal/ensure-buyer', comprador)).status,
    ).toBe(200)

    const forjado = await assinado('institutions', 'segredo-errado-errado', '/messaging/send', '{}')
    expect(forjado.status).toBe(401)
  })

  test('lote 14: o funil confere e confirma; os perfis do auth são só do institutions', async () => {
    const corpo = JSON.stringify({ enrollmentId: INSCRICAO, accountId: ID })
    for (const caminho of [
      '/institutions/internal/codes/lookup',
      '/institutions/internal/enrollments/check',
      '/institutions/internal/enrollments/confirm',
      // Lote 15: a elegibilidade ao preço do código.
      '/institutions/internal/families/code-plan-eligibility',
    ]) {
      const ok = await assinado('funnel', FUNIL_SEGREDO, caminho, corpo)
      expect(ok.status).toBe(200)
      expect(encaminhado?.url).toBe(env.INSTITUTIONS_URL)
      expect(encaminhado?.headers.get('x-consumer-id')).toBe('funnel')
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
      for (const [consumidor, segredo] of [
        ['outro', OUTRO_CONSUMIDOR],
        ['institutions', HMAC_SECRET],
      ] as const) {
        expect((await assinado(consumidor, segredo, caminho, corpo)).status).toBe(403)
        expect(encaminhado).toBeUndefined()
      }
    }
    for (const caminho of ['/auth/internal/profiles', '/auth/internal/profiles/ownership']) {
      const ok = await assinado('institutions', HMAC_SECRET, caminho, corpo)
      expect(ok.status).toBe(200)
      expect(encaminhado?.url).toBe('http://auth.local')
      expect(encaminhado?.headers.get('x-internal-token')).toBe(AUTH_TOKEN)
      expect(encaminhado?.headers.get('x-consumer-id')).toBe('institutions')
      expect((await assinado('funnel', FUNIL_SEGREDO, caminho, corpo)).status).toBe(403)
      expect(encaminhado).toBeUndefined()
    }
  })

  test('lote 14: a consulta do código é pública; a inscrição pede conta ativa; o aluno do Kids não passa', async () => {
    const publica = await pedir('POST', '/institutions/codes/lookup')
    expect(publica.status).toBe(200)
    expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
    expect(encaminhado?.headers.get('x-auth-user-id')).toBeNull()

    expect((await pedir('GET', inscricoes)).status).toBe(401)
    expect(encaminhado).toBeUndefined()
    for (const [metodo, caminho] of [
      ['GET', `${inscricoes}/options?code=GIRASSOL-CRIAR`],
      ['GET', inscricoes],
      ['POST', inscricoes],
      ['GET', `${inscricoes}/${INSCRICAO}`],
      ['POST', `${inscricoes}/${INSCRICAO}/child`],
      ['POST', `${inscricoes}/${INSCRICAO}/end`],
    ] as const) {
      const conta = await pedir(metodo, caminho, 'customer')
      expect(conta.status).toBe(200)
      expect(encaminhado?.headers.get('x-auth-user-id')).toBe('user-customer')
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
    }
    // O aluno do Kids é recusado pela política, antes de ir ao Auth.
    const aluno = await pedir('GET', inscricoes, 'customer', {
      kids: {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
    })
    expect(aluno.status).toBe(403)
    expect(encaminhado).toBeUndefined()
    // O responsável do Kids também é recusado pela política desde 03/12/2026: coberto em
    // kidsMayAccess (a conferência da sessão no Auth não existe neste app de teste).
  })

  test('lote 17: só o consumidor institutions sincroniza o mural, com o token do hub', async () => {
    const caminho = `/hub/internal/institution-walls/${ID}`
    const corpo = JSON.stringify({
      kind: 'escola',
      name: 'Colégio Araucária',
      status: 'em_uso',
      muralOn: true,
      participants: [],
      version: 1,
    })
    const ok = await assinado('institutions', HMAC_SECRET, caminho, corpo, 'PUT')
    expect(ok.status).toBe(200)
    expect(encaminhado?.url).toBe('http://hub.local')
    expect(encaminhado?.path).toBe(caminho)
    expect(encaminhado?.headers.get('x-internal-token')).toBe(HUB_TOKEN)
    expect(encaminhado?.headers.get('x-consumer-id')).toBe('institutions')
    for (const [consumidor, segredo] of [
      ['outro', OUTRO_CONSUMIDOR],
      ['funnel', FUNIL_SEGREDO],
    ] as const) {
      expect((await assinado(consumidor, segredo, caminho, corpo, 'PUT')).status).toBe(403)
      expect(encaminhado).toBeUndefined()
    }
    // Um JWT de conta não sincroniza (a rota é só HMAC).
    expect((await pedir('PUT', caminho, 'admin')).status).toBe(401)
    expect(encaminhado).toBeUndefined()
  })

  test('lote 17: tirar do ar pela instituição leva o vínculo do token, nunca o do cliente', async () => {
    const caminho = `/hub/institution/${ID}/threads/${INSCRICAO}/hide`
    expect((await pedir('POST', caminho)).status).toBe(401)
    expect(encaminhado).toBeUndefined()
    const professor = await pedir('POST', caminho, 'customer', {
      inst: [{ i: ID, k: 'escola', r: 'professor' }],
    })
    expect(professor.status).toBe(200)
    expect(encaminhado?.url).toBe('http://hub.local')
    expect(encaminhado?.headers.get('x-internal-token')).toBe(HUB_TOKEN)
    expect(encaminhado?.headers.get('x-auth-institutions')).toBe(`${ID}:escola:professor`)
    // Sem vínculo no token, o cabeçalho não vai (o hub responde 403 NOT_WALL_STAFF).
    expect((await pedir('POST', caminho, 'customer')).status).toBe(200)
    expect(encaminhado?.headers.get('x-auth-institutions')).toBeNull()
    // O aluno do Kids é recusado pela política, antes de ir ao Auth.
    const aluno = await pedir('POST', caminho, 'customer', {
      inst: [{ i: ID, k: 'escola', r: 'aluno', g: 'ef6' }],
      kids: {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
    })
    expect(aluno.status).toBe(403)
    expect(encaminhado).toBeUndefined()
  })

  test('lote 18: só o consumidor institutions lê os conjuntos e as evidências, com o token do members', async () => {
    const corpo = JSON.stringify({
      institutionId: ID,
      lessonIds: [TAREFA],
      profileIds: [INSCRICAO],
    })
    for (const [metodo, caminho, enviado] of [
      ['GET', '/members/internal/lesson-sets', ''],
      ['GET', `/members/internal/lesson-sets/${TAREFA}`, ''],
      ['POST', '/members/internal/lesson-evidence', corpo],
    ] as const) {
      const ok = await assinado('institutions', HMAC_SECRET, caminho, enviado, metodo)
      expect({ caminho, status: ok.status }).toEqual({ caminho, status: 200 })
      expect(encaminhado?.url).toBe('http://members.local')
      expect(encaminhado?.path).toBe(caminho)
      expect(encaminhado?.headers.get('x-internal-token')).toBe(MEMBERS_TOKEN)
      expect(encaminhado?.headers.get('x-consumer-id')).toBe('institutions')
      // Outro consumidor HMAC (o funil, um qualquer) não lê as evidências de criança nenhuma.
      for (const [consumidor, segredo] of [
        ['outro', OUTRO_CONSUMIDOR],
        ['funnel', FUNIL_SEGREDO],
      ] as const) {
        expect((await assinado(consumidor, segredo, caminho, enviado, metodo)).status).toBe(403)
        expect(encaminhado).toBeUndefined()
      }
      // Um JWT de conta, mesmo da equipe, não chega (a rota é só HMAC).
      expect((await pedir(metodo, caminho, 'admin')).status).toBe(401)
      expect(encaminhado).toBeUndefined()
    }
  })

  test('lote 18: o espaço leva o vínculo do token; a lista da equipe é da equipe', async () => {
    const espaco = `/institutions/space/${ID}/assignments`
    for (const [metodo, caminho] of [
      ['GET', `${espaco}/options`],
      ['GET', `${espaco}?state=abertas`],
      ['POST', espaco],
      ['GET', `${espaco}/${TAREFA}?profileId=${INSCRICAO}`],
      ['PATCH', `${espaco}/${TAREFA}`],
      ['POST', `${espaco}/${TAREFA}/pass`],
      ['POST', `${espaco}/${TAREFA}/end`],
    ] as const) {
      expect((await pedir(metodo, caminho)).status).toBe(401)
      expect(encaminhado).toBeUndefined()
      const professor = await pedir(metodo, caminho, 'customer', {
        inst: [{ i: ID, k: 'escola', r: 'professor' }],
      })
      expect({ caminho, status: professor.status }).toEqual({ caminho, status: 200 })
      expect(encaminhado?.url).toBe(env.INSTITUTIONS_URL)
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
      expect(encaminhado?.headers.get('x-auth-institutions')).toBe(`${ID}:escola:professor`)
      // O aluno do Kids é recusado pela política, antes de ir ao Auth.
      const aluno = await pedir(metodo, caminho, 'customer', {
        inst: [{ i: ID, k: 'escola', r: 'aluno', g: 'ef6' }],
        kids: {
          kind: 'student',
          sessionId: crypto.randomUUID(),
          deviceId: crypto.randomUUID(),
          grantId: crypto.randomUUID(),
        },
      })
      expect(aluno.status).toBe(403)
      expect(encaminhado).toBeUndefined()
    }
    const lista = `${base}/${ID}/assignments`
    expect((await pedir('GET', lista, 'customer')).status).toBe(403)
    expect(encaminhado).toBeUndefined()
    expect((await pedir('GET', lista, 'staff')).status).toBe(200)
    expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
  })
})
