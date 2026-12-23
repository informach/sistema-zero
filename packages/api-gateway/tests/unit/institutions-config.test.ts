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
        'auth-internal-profiles-ownership',
        'messaging-send',
        'hub-internal-institution-wall-sync',
        'members-internal-lesson-sets-list',
        'members-internal-lesson-set-get',
        'members-internal-lesson-evidence',
        'members-internal-class-ranking',
        'members-internal-school-content-resolve',
        'members-internal-school-content-attempts',
        'members-internal-school-workshop-courses',
        'members-internal-school-workshop-course',
        'members-internal-school-workshops-materialize',
        'members-internal-school-workshops-cancel',
        'auth-internal-school-profiles',
        'auth-internal-school-profiles-resolve',
        'auth-internal-school-tickets',
        'auth-internal-school-badges',
        'auth-internal-school-learners-revoke',
        'auth-internal-school-device-codes',
        'auth-internal-school-devices-list',
        'auth-internal-school-devices-revoke',
        // Multiplayer na escola: a sessão do crachá ainda aberta e o tempo do tablet.
        'auth-internal-school-session-standing',
        // E6: as vagas e as licenças da escola no Members.
        'members-internal-school-access-contract',
        'members-internal-school-access-seats',
        'members-internal-school-access-staff',
        // Revisão do lote F: a guarda de agora de quem acompanha o perfil.
        'auth-internal-guardian-authorization',
        // C4: o mural da escola (o envio e a decisão no hub; a fonte do jogo no Members).
        'hub-internal-school-wall-submit',
        'hub-internal-school-wall-query',
        // Revisão do C4: a conta exata do P1 e do P2.
        'hub-internal-school-wall-count',
        'hub-internal-school-wall-decide',
        'hub-internal-school-wall-withdraw',
        'members-internal-school-wall-sources',
        'members-internal-school-wall-download',
        // Lote M: o propósito da junção do perfil da escola no da família.
        'auth-internal-profile-merge-purpose',
      ],
    })
    // Toda rota da lista existe (as daqui e o envio do Messaging da config real). E1: o consumidor
    // não alcança mais a concessão manual do members (a cortesia saiu).
    expect(
      realConfig.routes.find((r) => r.id === 'members-webhook-grant-manual')?.auth,
    ).toMatchObject({ allowedConsumers: ['referrals'] })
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
        // Lote 18: os conjuntos e as evidências vão ao members.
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
      // E1: o código da instituição saiu.
      ['POST', `${base}/${ID}/codes`],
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

  test('lote 14: a inscrição que existe, cada rota com a auth, o limite e o corpo do contrato', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const familia = [
      ['GET', inscricoes, 'institutions-enrollment-list', 120, undefined, false],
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
    // O dono do perfil no auth (a família escolhe a criança da conta): HMAC só do institutions.
    const dono = registry.resolve('POST', '/auth/internal/profiles/ownership', 'v1')?.route
    expect(dono?.id).toBe('auth-internal-profiles-ownership')
    expect(dono?.service).toBe('auth')
    expect(dono?.auth).toEqual({
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['institutions'],
    })
    expect(dono?.transforms).toEqual(authTransforms)
    expect(dono?.maxBodyBytes).toBe(4 * 1024)
    expect(dono?.rateLimit).toMatchObject({ max: 300, by: 'principal' })
    // E1 (04/12/2026): a consulta do código, as opções, criar pelo código, as rotas do funil e
    // criar o perfil da criança inscrita saíram; o resto nunca existiu.
    for (const [metodo, caminho] of [
      ['POST', '/institutions/codes/lookup'],
      ['POST', '/institutions/internal/codes/lookup'],
      ['GET', `${inscricoes}/options`],
      ['POST', inscricoes],
      ['POST', '/institutions/internal/enrollments/check'],
      ['POST', '/institutions/internal/enrollments/confirm'],
      ['POST', '/auth/internal/profiles'],
      ['GET', '/institutions/codes/lookup'],
      ['PATCH', `${inscricoes}/${INSCRICAO}`],
      ['DELETE', `${inscricoes}/${INSCRICAO}`],
      ['GET', `${inscricoes}/${INSCRICAO}/child`],
      ['GET', '/auth/internal/profiles/ownership'],
    ] as const) {
      const id = registry.resolve(metodo, caminho, 'v1')?.route.id ?? ''
      // `GET /enrollments/options` cai no `/:id` (o serviço responde 404 para o id torto).
      const esperado = caminho === `${inscricoes}/options` ? 'institutions-enrollment-get' : ''
      expect({
        metodo,
        caminho,
        id: /^institutions-|^auth-internal-profiles/.test(id) ? id : '',
      }).toEqual({
        metodo,
        caminho,
        id: esperado,
      })
    }
  })
  test('lote 14: as colisões resolvem para a rota certa', () => {
    const registry = registroComReais()
    expect(registry.resolve('GET', `${inscricoes}/${INSCRICAO}`, 'v1')?.route.id).toBe(
      'institutions-enrollment-get',
    )
    expect(registry.resolve('POST', `${inscricoes}/${INSCRICAO}/end`, 'v1')?.route.id).toBe(
      'institutions-enrollment-end',
    )
    // O dono do perfil (POST) não colide com o perfil público (GET).
    expect(
      registry.resolve('GET', `/auth/internal/profiles/${INSCRICAO}/public`, 'v1')?.route.id,
    ).toBe('auth-internal-profile-public')
    expect(registry.resolve('POST', '/auth/internal/profiles/ownership', 'v1')?.route.id).toBe(
      'auth-internal-profiles-ownership',
    )
  })
  test('sem telas de instituição: a inscrição pelo código (lote 14) fica fora do Kids', () => {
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
      expect(kidsMayAccess(aluno, caminho, metodo, 'crianca')).toBe(false)
    }
  })

  test('E1: a elegibilidade ao preço do código (lote 15) saiu da borda', () => {
    const registry = registroComReais()
    const caminho = '/institutions/internal/families/code-plan-eligibility'
    for (const metodo of ['GET', 'POST', 'PUT', 'DELETE'] as const)
      expect(registry.resolve(metodo, caminho, 'v1')).toBeUndefined()
    const consumerRoutes: readonly string[] = INSTITUTIONS_CONSUMER_ROUTE_IDS
    expect(consumerRoutes.includes('institutions-internal-code-plan-eligibility')).toBe(false)
  })
  test('E1: as rotas da cortesia (lote 16) e a contagem dos pagantes saíram da borda', () => {
    const registry = registroComReais()
    const espaco = `/institutions/space/${ID}`
    for (const [metodo, caminho] of [
      ['GET', `${base}/${ID}/courtesy`],
      ['POST', `${base}/${ID}/courtesies`],
      ['POST', `${base}/${ID}/courtesies/${INSCRICAO}/cancel`],
      ['POST', `${base}/${ID}/courtesies/${INSCRICAO}/stop`],
      ['POST', `${base}/${ID}/courtesy/recount`],
      ['GET', `${espaco}/courtesy`],
      ['POST', `${espaco}/courtesies`],
      ['POST', `${espaco}/courtesies/${INSCRICAO}/cancel`],
      ['POST', `${espaco}/courtesies/${INSCRICAO}/stop`],
      ['POST', `${inscricoes}/${INSCRICAO}/courtesy`],
      ['POST', '/members/internal/families/code-plan-payers'],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
    const consumerRoutes: readonly string[] = INSTITUTIONS_CONSUMER_ROUTE_IDS
    for (const id of ['members-webhook-grant-manual', 'members-internal-code-plan-payers'])
      expect(consumerRoutes.includes(id)).toBe(false)
    // Sem INSTITUTIONS_URL, nada aparece (a config real só é conferida sem a variável).
    if (!process.env.INSTITUTIONS_URL) {
      for (const caminho of ['/institutions/space', '/members/internal/families/code-plan-payers'])
        expect(realConfig.routes.some((r) => r.pathPattern.startsWith(caminho))).toBe(false)
    }
  })
  test('sem telas de instituição: a cortesia (lote 16) e o espaço da instituição ficam fora do Kids', () => {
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
      // Só as tarefas do Escola: o "Passar para" da equipe (`/helpdesk/team/assignments`) é outra coisa.
      expect(
        realConfig.routes.some(
          (r) =>
            r.pathPattern.startsWith('/institutions/') && r.pathPattern.includes('/assignments'),
        ),
      ).toBe(false)
    }
    expect(realConfig.routes.map((r) => r.id)).toEqual(
      expect.arrayContaining(['members-admin-lesson-sets-read', 'members-admin-lesson-sets-write']),
    )
  })

  test('lote 18: o aluno e o responsável não alcançam a tarefa, o plano nem os conjuntos', () => {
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
      expect({
        metodo,
        caminho,
        crianca: kidsMayAccess(aluno, caminho, metodo, 'crianca'),
      }).toEqual({ metodo, caminho, crianca: false })
    }
  })

  test('E1: as rotas da área (lote 19), as idades e os postos saíram da borda', () => {
    const registry = registroComReais()
    const espaco = `/institutions/space/${ID}`
    const PERFIL = '77777777-7777-4777-8777-777777777777'
    for (const [metodo, caminho] of [
      ['GET', '/institutions/space'],
      ['GET', espaco],
      ['GET', `${espaco}/overview`],
      ['GET', `${espaco}/children`],
      ['GET', `${espaco}/children/${PERFIL}`],
      ['GET', `${espaco}/professionals`],
      ['POST', `${espaco}/invitations`],
      ['POST', `${espaco}/invitations/${CONVITE}/resend`],
      ['POST', `${espaco}/invitations/${CONVITE}/revoke`],
      ['POST', `${espaco}/enrollments/${INSCRICAO}/professional`],
      ['POST', `${espaco}/enrollments/${INSCRICAO}/end`],
      ['GET', '/institutions/me/plans'],
      ['GET', `${inscricoes}/${INSCRICAO}/follow-up`],
      ['POST', '/auth/internal/profiles/ages'],
      ['POST', '/members/internal/journey-levels'],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
    const consumerRoutes: readonly string[] = INSTITUTIONS_CONSUMER_ROUTE_IDS
    for (const id of ['auth-internal-profiles-ages', 'members-internal-journey-levels'])
      expect(consumerRoutes.includes(id)).toBe(false)
    // A rota das evidências não muda (o limite do agregado e o corpo de 16 KB ficam).
    expect(
      registry.resolve('POST', '/members/internal/lesson-evidence', 'v1')?.route,
    ).toMatchObject({ maxBodyBytes: 16 * 1024, rateLimit: { max: 600 } })
    // O mural e a tarefa do espaço continuam.
    expect(registry.resolve('GET', `${espaco}/mural`, 'v1')?.route.id).toBe(
      'institutions-space-mural-get',
    )
    expect(registry.resolve('GET', `${espaco}/assignments`, 'v1')?.route.id).toBe(
      'institutions-space-assignments-list',
    )
  })
  test('sem telas de instituição: o acompanhamento e o cartão do plano (lote 19) ficam fora do Kids', () => {
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    const espaco = `/institutions/space/${ID}`
    const followUp = `${inscricoes}/${INSCRICAO}/follow-up`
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

  test('E2: as rotas da escola, cada uma com a auth, o limite, o corpo e o prazo', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const CONTRATO = '88888888-8888-4888-8888-888888888888'
    const COBRANCA = '99999999-9999-4999-8999-999999999999'
    const PASSO = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
    const equipe = [...TEAM_ROLES]
    const admins = [...TEAM_ADMIN_ROLES]
    // A equipe: o bloco da escola é leitura da equipe; o resto, escrita só do admin, com trilha.
    for (const [metodo, caminho, id, papeis] of [
      ['GET', `${base}/${ID}/school`, 'institutions-admin-school-get', equipe],
      ['POST', `${base}/${ID}/contracts`, 'institutions-admin-contract-create', admins],
      [
        'PATCH',
        `${base}/${ID}/contracts/${CONTRATO}`,
        'institutions-admin-contract-update',
        admins,
      ],
      // Descartar o rascunho (o que já entrou em vigor se encerra).
      [
        'DELETE',
        `${base}/${ID}/contracts/${CONTRATO}`,
        'institutions-admin-contract-discard',
        admins,
      ],
      [
        'POST',
        `${base}/${ID}/contracts/${CONTRATO}/activate`,
        'institutions-admin-contract-activate',
        admins,
      ],
      [
        'POST',
        `${base}/${ID}/contracts/${CONTRATO}/notice`,
        'institutions-admin-contract-notice',
        admins,
      ],
      [
        'POST',
        `${base}/${ID}/contracts/${CONTRATO}/end`,
        'institutions-admin-contract-end',
        admins,
      ],
      [
        'PUT',
        `${base}/${ID}/contracts/${CONTRATO}/modules`,
        'institutions-admin-contract-modules',
        admins,
      ],
      [
        'POST',
        `${base}/${ID}/contracts/${CONTRATO}/charges`,
        'institutions-admin-charge-create',
        admins,
      ],
      ['PATCH', `${base}/${ID}/charges/${COBRANCA}`, 'institutions-admin-charge-update', admins],
      ['POST', `${base}/${ID}/charges/${COBRANCA}/paid`, 'institutions-admin-charge-paid', admins],
      [
        'POST',
        `${base}/${ID}/charges/${COBRANCA}/cancel`,
        'institutions-admin-charge-cancel',
        admins,
      ],
      [
        'POST',
        `${base}/${ID}/contracts/${CONTRATO}/steps`,
        'institutions-admin-step-create',
        admins,
      ],
      ['PATCH', `${base}/${ID}/steps/${PASSO}`, 'institutions-admin-step-update', admins],
      ['DELETE', `${base}/${ID}/steps/${PASSO}`, 'institutions-admin-step-delete', admins],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ roles: [...papeis], statuses: ['active'] })
      expect(rota?.transforms).toEqual(tokenInterno)
      if (metodo === 'GET') {
        expect(rota?.audit).toBeUndefined()
        expect(rota?.rateLimit).toMatchObject({ max: 120, by: 'principal' })
      } else {
        expect(rota?.audit).toBeDefined()
        expect(rota?.maxBodyBytes).toBe(16 * 1024)
        expect(rota?.rateLimit).toMatchObject({ max: 60, by: 'principal' })
      }
    }
    // O espaço: qualquer conta ativa chega (o serviço confere o vínculo, o papel e o convite
    // aceito); as escritas têm trilha, corpo pequeno e o prazo da conferência no auth.
    const espaco = `/institutions/space/${ID}/school`
    const TURMA = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb'
    const PESSOA = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc'
    for (const [metodo, caminho, id] of [
      ['GET', espaco, 'institutions-space-school-get'],
      ['GET', `${espaco}/contract`, 'institutions-space-school-contract'],
      ['GET', `${espaco}/charges`, 'institutions-space-school-charges'],
      ['GET', `${espaco}/implantation`, 'institutions-space-school-implantation'],
      ['GET', `${espaco}/years`, 'institutions-space-school-years-list'],
      ['POST', `${espaco}/years`, 'institutions-space-school-year-create'],
      ['PATCH', `${espaco}/years/${TURMA}`, 'institutions-space-school-year-update'],
      ['GET', `${espaco}/classes`, 'institutions-space-school-classes-list'],
      ['POST', `${espaco}/classes`, 'institutions-space-school-class-create'],
      ['PATCH', `${espaco}/classes/${TURMA}`, 'institutions-space-school-class-update'],
      ['POST', `${espaco}/classes/${TURMA}/close`, 'institutions-space-school-class-close'],
      ['PUT', `${espaco}/classes/${TURMA}/ranking`, 'institutions-space-school-class-ranking-set'],
      // Multiplayer na escola: o combinado, encerrar a sala e tirar o aluno (com trilha).
      [
        'PUT',
        `${espaco}/classes/${TURMA}/game-rooms/switch`,
        'institutions-space-school-game-rooms-switch',
      ],
      [
        'POST',
        `${espaco}/classes/${TURMA}/game-rooms/${PESSOA}/close`,
        'institutions-space-school-game-room-close',
      ],
      [
        'POST',
        `${espaco}/classes/${TURMA}/game-rooms/${PESSOA}/players/${PESSOA}/remove`,
        'institutions-space-school-game-room-remove',
      ],
      [
        'PUT',
        `${espaco}/classes/${TURMA}/teachers/${PESSOA}`,
        'institutions-space-school-teacher-add',
      ],
      [
        'DELETE',
        `${espaco}/classes/${TURMA}/teachers/${PESSOA}`,
        'institutions-space-school-teacher-remove',
      ],
      ['GET', `${espaco}/my-classes`, 'institutions-space-school-my-classes'],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.transforms).toEqual(tokenInterno)
      if (metodo === 'GET') {
        expect(rota?.audit).toBeUndefined()
        expect(rota?.rateLimit).toMatchObject({ max: 120, by: 'principal' })
        expect(rota?.maxBodyBytes).toBeUndefined()
        expect(rota?.timeoutMs).toBeUndefined()
      } else {
        expect(rota?.audit).toBeDefined()
        expect(rota?.rateLimit).toMatchObject({ max: 20, by: 'principal' })
        expect(rota?.maxBodyBytes).toBe(4096)
        expect(rota?.timeoutMs).toBe(15_000)
      }
    }
    // Nada a mais: a cobrança só nasce no contrato, o espaço não apaga ano nem turma, não muda o
    // contrato nem as cobranças, e a lista de contratos da equipe sai no bloco da escola.
    for (const [metodo, caminho] of [
      ['GET', `${base}/${ID}/contracts`],
      ['POST', `${base}/${ID}/charges`],
      ['DELETE', `${base}/${ID}/charges/${COBRANCA}`],
      ['GET', `${base}/${ID}/steps`],
      ['POST', espaco],
      ['PATCH', `${espaco}/contract`],
      ['POST', `${espaco}/charges`],
      ['POST', `${espaco}/implantation`],
      ['DELETE', `${espaco}/years/${TURMA}`],
      ['DELETE', `${espaco}/classes/${TURMA}`],
      ['GET', `${espaco}/classes/${TURMA}`],
      ['POST', `${espaco}/classes/${TURMA}/teachers/${PESSOA}`],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
    // Sem INSTITUTIONS_URL, nada da escola aparece na config real.
    if (!process.env.INSTITUTIONS_URL)
      expect(
        realConfig.routes.some(
          (r) => r.pathPattern.includes('/school') && r.pathPattern.startsWith('/institutions'),
        ),
      ).toBe(false)
  })

  test('E2: o aluno e o responsável do Kids não alcançam a escola', () => {
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    const espaco = `/institutions/space/${ID}/school`
    for (const [metodo, caminho] of [
      ['GET', espaco],
      ['GET', `${espaco}/my-classes`],
      ['GET', `${espaco}/classes`],
      ['POST', `${espaco}/classes`],
      ['GET', `${espaco}/charges`],
      ['GET', `${base}/${ID}/school`],
      ['POST', `${base}/${ID}/contracts`],
    ] as const) {
      expect({
        metodo,
        caminho,
        crianca: kidsMayAccess(aluno, caminho, metodo, 'crianca'),
      }).toEqual({ metodo, caminho, crianca: false })
    }
  })

  test('A2: a equipe da escola pelo app Escola, com a auth do espaço; o Kids não alcança', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const espaco = `/institutions/space/${ID}/school`
    for (const [metodo, caminho, id] of [
      ['GET', `${espaco}/people`, 'institutions-space-school-people'],
      ['POST', `${espaco}/invitations`, 'institutions-space-school-invitation-create'],
      [
        'POST',
        `${espaco}/invitations/${CONVITE}/resend`,
        'institutions-space-school-invitation-resend',
      ],
      [
        'POST',
        `${espaco}/invitations/${CONVITE}/revoke`,
        'institutions-space-school-invitation-revoke',
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.transforms).toEqual(tokenInterno)
      if (metodo === 'GET') expect(rota?.audit).toBeUndefined()
      else {
        expect(rota?.audit).toBeDefined()
        expect(rota?.maxBodyBytes).toBe(4096)
        expect(rota?.rateLimit).toMatchObject({ max: 20, by: 'principal' })
      }
    }
    // Nada a mais: o espaço não apaga convite nem muda a função de ninguém.
    for (const [metodo, caminho] of [
      ['DELETE', `${espaco}/invitations/${CONVITE}`],
      ['PATCH', `${espaco}/invitations/${CONVITE}`],
      ['GET', `${espaco}/invitations`],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
    // G12: as referências da BNCC das aulas atribuídas, no Members, com o token interno dele.
    const bncc = registry.resolve('POST', '/members/school/curriculum-refs', 'v1')?.route
    expect(bncc).toMatchObject({
      id: 'members-school-curriculum-refs',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersTransforms,
      maxBodyBytes: 4096,
    })
    expect(bncc?.audit).toBeUndefined()
    expect(registry.resolve('GET', '/members/school/curriculum-refs', 'v1')).toBeUndefined()
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    for (const [metodo, caminho] of [
      ['GET', `${espaco}/people`],
      ['POST', `${espaco}/invitations`],
      ['POST', '/members/school/curriculum-refs'],
    ] as const) {
      expect(kidsMayAccess(aluno, caminho, metodo, 'crianca')).toBe(false)
    }
  })

  test('E-2 das oficinas: a delegação de educador no espaço e a autoridade só do HMAC do members', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const espaco = `/institutions/space/${ID}/school`
    const DELEGACAO = '88888888-8888-4888-8888-888888888888'
    for (const [metodo, caminho, id] of [
      ['GET', `${espaco}/educator-delegations`, 'institutions-space-school-educator-delegations'],
      [
        'POST',
        `${espaco}/educator-delegations`,
        'institutions-space-school-educator-delegation-grant',
      ],
      [
        'POST',
        `${espaco}/educator-delegations/${DELEGACAO}/revoke`,
        'institutions-space-school-educator-delegation-revoke',
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.transforms).toEqual(tokenInterno)
      if (metodo === 'GET') expect(rota?.audit).toBeUndefined()
      else expect(rota?.audit).toBeDefined()
    }
    // Nada a mais: a delegação não é apagada nem mudada (revogar e conceder outra).
    for (const [metodo, caminho] of [
      ['DELETE', `${espaco}/educator-delegations/${DELEGACAO}`],
      ['PATCH', `${espaco}/educator-delegations/${DELEGACAO}`],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
    const autoridade = registry.resolve(
      'POST',
      '/institutions/internal/school-workshops/authority',
      'v1',
    )?.route
    expect(autoridade).toMatchObject({
      id: 'institutions-internal-school-workshops-authority',
      service: 'institutions',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
      transforms: tokenInterno,
      maxBodyBytes: 4096,
    })
    // Trilhas por faixa (T3): a turma vigente e o piso de cada perfil, só do HMAC members.
    expect(
      registry.resolve('POST', '/institutions/internal/profile-class-bands', 'v1')?.route,
    ).toMatchObject({
      id: 'institutions-internal-profile-class-bands',
      service: 'institutions',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
      transforms: tokenInterno,
      maxBodyBytes: 8192,
    })
    expect(registry.resolve('GET', '/institutions/internal/profile-class-bands', 'v1')).toBe(
      undefined,
    )
    // E-3: os cursos aptos e as ofertas no espaço; as leituras do Members só do HMAC institutions.
    const OFERTA = '99999999-9999-4999-8999-999999999999'
    for (const [metodo, caminho, id] of [
      ['GET', `${espaco}/workshop-courses`, 'institutions-space-school-workshop-courses'],
      ['GET', `${espaco}/workshop-offerings`, 'institutions-space-school-workshop-offerings'],
      [
        'POST',
        `${espaco}/workshop-offerings`,
        'institutions-space-school-workshop-offering-create',
      ],
      [
        'PATCH',
        `${espaco}/workshop-offerings/${OFERTA}`,
        'institutions-space-school-workshop-offering-update',
      ],
      [
        'POST',
        `${espaco}/workshop-offerings/${OFERTA}/archive`,
        'institutions-space-school-workshop-offering-archive',
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.transforms).toEqual(tokenInterno)
    }
    expect(
      registry.resolve('DELETE', `${espaco}/workshop-offerings/${OFERTA}`, 'v1'),
    ).toBeUndefined()
    // E-4: a agenda no espaço; nunca apagada.
    for (const [metodo, caminho, id, corpo] of [
      ['GET', `${espaco}/workshop-schedules`, 'institutions-space-school-workshop-schedules', null],
      [
        'POST',
        `${espaco}/workshop-schedules`,
        'institutions-space-school-workshop-schedule-create',
        16 * 1024,
      ],
      [
        'POST',
        `${espaco}/workshop-schedules/${OFERTA}/reschedule`,
        'institutions-space-school-workshop-schedule-reschedule',
        16 * 1024,
      ],
      [
        'POST',
        `${espaco}/workshop-schedules/${OFERTA}/cancel`,
        'institutions-space-school-workshop-schedule-cancel',
        4096,
      ],
      [
        'POST',
        `${espaco}/workshop-schedules/${OFERTA}/sync`,
        'institutions-space-school-workshop-schedule-sync',
        4096,
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, id: rota?.id }).toEqual({ caminho, id })
      expect(rota?.transforms).toEqual(tokenInterno)
      if (corpo !== null) expect(rota?.maxBodyBytes).toBe(corpo)
    }
    expect(
      registry.resolve('DELETE', `${espaco}/workshop-schedules/${OFERTA}`, 'v1'),
    ).toBeUndefined()
    for (const [caminho, id] of [
      [
        '/members/internal/school-content/workshop-courses',
        'members-internal-school-workshop-courses',
      ],
      [
        `/members/internal/school-content/workshop-courses/${OFERTA}`,
        'members-internal-school-workshop-course',
      ],
    ] as const)
      expect(registry.resolve('GET', caminho, 'v1')?.route).toMatchObject({
        id,
        service: 'members',
        auth: {
          required: true,
          mode: 'any',
          strategies: ['hmac'],
          allowedConsumers: ['institutions'],
        },
      })
  })

  test('A3: as telas do professor, com a auth do espaço e do Members; o Kids não alcança', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const TURMA = '77777777-7777-4777-8777-777777777777'
    const alunos = `/institutions/space/${ID}/school/classes/${TURMA}/students`
    expect(registry.resolve('GET', alunos, 'v1')?.route).toMatchObject({
      id: 'institutions-space-school-class-students',
      service: 'institutions',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: tokenInterno,
      rateLimit: { max: 120, by: 'principal' },
    })
    expect(registry.resolve('POST', alunos, 'v1')).toBeUndefined()
    // Revisão da A3: o que pede a atenção (P1), só leitura, com o prazo das tentativas no members.
    const atencao = `/institutions/space/${ID}/school/attention`
    expect(registry.resolve('GET', atencao, 'v1')?.route).toMatchObject({
      id: 'institutions-space-school-attention',
      service: 'institutions',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: tokenInterno,
      rateLimit: { max: 120, by: 'principal' },
      timeoutMs: 15_000,
    })
    expect(registry.resolve('POST', atencao, 'v1')).toBeUndefined()
    // Trilhas por faixa (G1b): o ranking da turma, a régua das telas de turma, com o prazo do Members.
    const ranking = `/institutions/space/${ID}/school/classes/${TURMA}/ranking`
    expect(registry.resolve('GET', ranking, 'v1')?.route).toMatchObject({
      id: 'institutions-space-school-class-ranking',
      service: 'institutions',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: tokenInterno,
      rateLimit: { max: 120, by: 'principal' },
      timeoutMs: 15_000,
    })
    expect(registry.resolve('PATCH', ranking, 'v1')).toBeUndefined()
    expect(
      registry.resolve('GET', '/institutions/school-student/class-ranking', 'v1')?.route,
    ).toMatchObject({
      id: 'institutions-school-student-class-ranking',
      service: 'institutions',
      transforms: tokenInterno,
      timeoutMs: 15_000,
    })
    // O que quem dá aula lê do Members: só leitura, com o token interno do Members.
    for (const [metodo, caminho, id] of [
      ['GET', '/members/school/band-tracks', 'members-school-band-tracks'],
      ['POST', '/members/school/lessons', 'members-school-lessons'],
      ['GET', '/members/school/library', 'members-school-library'],
      ['GET', '/members/school/formation', 'members-school-formation'],
      ['GET', '/members/school/workshop-help', 'members-school-workshop-help'],
      [
        'GET',
        '/members/school/workshop-help/0b8f3a52-6d1e-4c3b-9a77-2f1d5e8c4a10',
        'members-school-workshop-help-conversation',
      ],
      [
        'POST',
        '/members/school/workshop-help/0b8f3a52-6d1e-4c3b-9a77-2f1d5e8c4a10/reply',
        'members-school-workshop-help-reply',
      ],
      [
        'POST',
        '/members/school/workshop-help/0b8f3a52-6d1e-4c3b-9a77-2f1d5e8c4a10/read',
        'members-school-workshop-help-read',
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect(rota).toMatchObject({
        id,
        service: 'members',
        auth: { required: true, mode: 'any', strategies: ['jwt'] },
        authorize: { statuses: ['active'] },
        transforms: membersTransforms,
        timeoutMs: 15_000,
        rateLimit: { max: 60, by: 'principal' },
      })
      expect(rota?.audit).toBeUndefined()
      expect(rota?.maxBodyBytes).toBe(
        metodo === 'POST'
          ? id === 'members-school-workshop-help-reply'
            ? 32 * 1024
            : 4096
          : undefined,
      )
    }
    expect(registry.resolve('DELETE', '/members/school/workshop-help', 'v1')).toBeUndefined()
    expect(registry.resolve('GET', '/members/school/lessons', 'v1')).toBeUndefined()
    expect(registry.resolve('POST', '/members/school/band-tracks', 'v1')).toBeUndefined()
    // A Jornada da escola saiu (trilhas por faixa, U3): a rota não existe mais na borda.
    expect(registry.resolve('GET', '/members/school/journey', 'v1')).toBeUndefined()
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    for (const [metodo, caminho] of [
      ['GET', alunos],
      ['GET', atencao],
      ['GET', '/members/school/band-tracks'],
      ['POST', '/members/school/lessons'],
      ['GET', '/members/school/library'],
      ['GET', '/members/school/formation'],
    ] as const) {
      expect(kidsMayAccess(aluno, caminho, metodo, 'crianca')).toBe(false)
    }
  })

  test('E3: os alunos, a planilha e a matrícula, cada rota com a auth, o limite, o corpo e o prazo', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const espaco = `/institutions/space/${ID}/school`
    const PLANILHA = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd'
    const MATRICULA = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
    const ANO = 'ffffffff-ffff-4fff-8fff-ffffffffffff'
    // [método, caminho, id, teto do corpo, prazo, limite por minuto]
    for (const [metodo, caminho, id, corpo, prazo, limite] of [
      [
        'POST',
        `${espaco}/imports`,
        'institutions-space-school-import-create',
        512 * 1024,
        20_000,
        10,
      ],
      [
        'GET',
        `${espaco}/imports/${PLANILHA}`,
        'institutions-space-school-import-get',
        undefined,
        undefined,
        120,
      ],
      [
        'POST',
        `${espaco}/imports/${PLANILHA}/apply`,
        'institutions-space-school-import-apply',
        4096,
        30_000,
        10,
      ],
      [
        'POST',
        `${espaco}/imports/${PLANILHA}/discard`,
        'institutions-space-school-import-discard',
        4096,
        15_000,
        20,
      ],
      [
        'GET',
        `${espaco}/students`,
        'institutions-space-school-students-list',
        undefined,
        undefined,
        120,
      ],
      [
        'POST',
        `${espaco}/enrollments/${MATRICULA}/activate`,
        'institutions-space-school-enrollment-activate',
        4096,
        15_000,
        20,
      ],
      [
        'POST',
        `${espaco}/enrollments/${MATRICULA}/end`,
        'institutions-space-school-enrollment-end',
        4096,
        15_000,
        20,
      ],
      [
        'POST',
        `${espaco}/enrollments/${MATRICULA}/move`,
        'institutions-space-school-enrollment-move',
        4096,
        15_000,
        20,
      ],
      [
        'GET',
        `${espaco}/years/${ANO}/export`,
        'institutions-space-school-year-export',
        undefined,
        undefined,
        120,
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.maxBodyBytes).toBe(corpo)
      expect(rota?.timeoutMs).toBe(prazo)
      expect(rota?.rateLimit).toMatchObject({ max: limite, by: 'principal' })
      if (metodo === 'GET') expect(rota?.audit).toBeUndefined()
      else expect(rota?.audit).toBeDefined()
    }
    // O PATCH do ano (E2) continua o dele; a exportação é só leitura.
    expect(registry.resolve('PATCH', `${espaco}/years/${ANO}`, 'v1')?.route.id).toBe(
      'institutions-space-school-year-update',
    )
    // Nada a mais: o espaço não apaga planilha, cadastro nem matrícula, nem cria matrícula avulsa.
    for (const [metodo, caminho] of [
      ['GET', `${espaco}/imports`],
      ['DELETE', `${espaco}/imports/${PLANILHA}`],
      ['PATCH', `${espaco}/imports/${PLANILHA}`],
      ['POST', `${espaco}/students`],
      ['GET', `${espaco}/students/${MATRICULA}`],
      ['POST', `${espaco}/enrollments`],
      ['GET', `${espaco}/enrollments/${MATRICULA}`],
      ['DELETE', `${espaco}/enrollments/${MATRICULA}`],
      ['POST', `${espaco}/years/${ANO}/export`],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
  })

  test('E3: o aluno e o responsável do Kids não alcançam os alunos, a planilha nem a matrícula', () => {
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    const espaco = `/institutions/space/${ID}/school`
    for (const [metodo, caminho] of [
      ['POST', `${espaco}/imports`],
      ['GET', `${espaco}/students`],
      ['POST', `${espaco}/enrollments/${INSCRICAO}/end`],
      ['GET', `${espaco}/years/${INSCRICAO}/export`],
    ] as const) {
      expect({
        metodo,
        caminho,
        crianca: kidsMayAccess(aluno, caminho, metodo, 'crianca'),
      }).toEqual({ metodo, caminho, crianca: false })
    }
  })

  test('E4: a atividade, os recados e a aula em sala, cada rota com a auth, o limite, o corpo e o prazo', () => {
    const registry = registroComReais()
    const tokenInterno = [
      { type: 'header-inject', options: { headers: { 'x-internal-token': TOKEN } } },
    ]
    const espaco = `/institutions/space/${ID}/school`
    const ATIVIDADE = 'abababab-abab-4bab-8bab-abababababab'
    const MATRICULA = 'cdcdcdcd-cdcd-4dcd-8dcd-cdcdcdcdcdcd'
    const TURMA = 'efefefef-efef-4fef-8fef-efefefefefef'
    const AULA_EM_SALA = '12121212-1212-4212-8212-121212121212'
    const atividade = `${espaco}/activities/${ATIVIDADE}`
    // [método, caminho, id, teto do corpo, prazo, limite por minuto]
    for (const [metodo, caminho, id, corpo, prazo, limite] of [
      [
        'GET',
        `${espaco}/activities`,
        'institutions-space-school-activities-list',
        undefined,
        undefined,
        120,
      ],
      [
        'POST',
        `${espaco}/activities`,
        'institutions-space-school-activity-create',
        64 * 1024,
        20_000,
        20,
      ],
      ['GET', atividade, 'institutions-space-school-activity-get', undefined, undefined, 120],
      ['PATCH', atividade, 'institutions-space-school-activity-update', 16 * 1024, 20_000, 20],
      ['POST', `${atividade}/open`, 'institutions-space-school-activity-open', 4096, 20_000, 20],
      ['POST', `${atividade}/close`, 'institutions-space-school-activity-close', 4096, 15_000, 20],
      [
        'POST',
        `${atividade}/students`,
        'institutions-space-school-activity-students',
        8192,
        15_000,
        20,
      ],
      [
        'GET',
        `${atividade}/results`,
        'institutions-space-school-activity-results',
        undefined,
        15_000,
        120,
      ],
      [
        'GET',
        `${atividade}/threads/${MATRICULA}`,
        'institutions-space-school-activity-thread',
        undefined,
        undefined,
        120,
      ],
      [
        'POST',
        `${atividade}/threads/${MATRICULA}/messages`,
        'institutions-space-school-activity-message',
        16 * 1024,
        15_000,
        60,
      ],
      [
        'POST',
        `${atividade}/threads/${MATRICULA}/read`,
        'institutions-space-school-activity-thread-read',
        4096,
        15_000,
        60,
      ],
      [
        'GET',
        `${espaco}/classes/${TURMA}/session`,
        'institutions-space-school-class-session-get',
        undefined,
        undefined,
        120,
      ],
      [
        'POST',
        `${espaco}/classes/${TURMA}/session`,
        'institutions-space-school-class-session-open',
        4096,
        15_000,
        20,
      ],
      [
        'PATCH',
        `${espaco}/sessions/${AULA_EM_SALA}`,
        'institutions-space-school-session-update',
        4096,
        15_000,
        20,
      ],
      [
        'POST',
        `${espaco}/sessions/${AULA_EM_SALA}/close`,
        'institutions-space-school-session-close',
        4096,
        15_000,
        20,
      ],
    ] as const) {
      const rota = registry.resolve(metodo, caminho, 'v1')?.route
      expect({ caminho, metodo, id: rota?.id }).toEqual({ caminho, metodo, id })
      expect(rota?.service).toBe('institutions')
      expect(rota?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(rota?.authorize).toEqual({ statuses: ['active'] })
      expect(rota?.transforms).toEqual(tokenInterno)
      expect(rota?.maxBodyBytes).toBe(corpo)
      expect(rota?.timeoutMs).toBe(prazo)
      expect(rota?.rateLimit).toMatchObject({ max: limite, by: 'principal' })
      if (metodo === 'GET') expect(rota?.audit).toBeUndefined()
      else expect(rota?.audit).toBeDefined()
    }
    // As rotas do E2 na mesma turma continuam as delas.
    expect(registry.resolve('PATCH', `${espaco}/classes/${TURMA}`, 'v1')?.route.id).toBe(
      'institutions-space-school-class-update',
    )
    expect(registry.resolve('POST', `${espaco}/classes/${TURMA}/close`, 'v1')?.route.id).toBe(
      'institutions-space-school-class-close',
    )
    // A rota interna da regra do Zappy: só o HMAC do members, com o token interno do serviço.
    const interna = registry.resolve(
      'POST',
      '/institutions/internal/class-sessions/status',
      'v1',
    )?.route
    expect(interna?.id).toBe('institutions-internal-class-session-status')
    expect(interna?.auth).toEqual({
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['members'],
    })
    expect(interna?.transforms).toEqual(tokenInterno)
    expect(interna?.maxBodyBytes).toBe(4096)
    // A família lê os recados: conta ativa, sem papel na borda, sem trilha (só leitura).
    const familia = registry.resolve(
      'GET',
      `/institutions/family/children/${MATRICULA}/school-messages`,
      'v1',
    )?.route
    expect(familia?.id).toBe('institutions-family-school-messages')
    expect(familia?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
    expect(familia?.authorize).toEqual({ statuses: ['active'] })
    expect(familia?.audit).toBeUndefined()
    // Lote F: a escola do filho (só leitura) e a correção depois do bilhete (com trilha).
    const escolaDoFilho = registry.resolve(
      'GET',
      `/institutions/family/children/${MATRICULA}/school`,
      'v1',
    )?.route
    expect(escolaDoFilho?.id).toBe('institutions-family-school')
    // Marco B (B3): o "Para fazer" de casa da criança (só leitura, sem papel na borda).
    const paraFazer = registry.resolve(
      'GET',
      '/institutions/learner/school-activities',
      'v1',
    )?.route
    expect(paraFazer?.id).toBe('institutions-learner-school-activities')
    expect(paraFazer?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
    expect(paraFazer?.authorize).toEqual({ statuses: ['active'] })
    expect(paraFazer?.audit).toBeUndefined()
    expect(
      registry.resolve('POST', '/institutions/learner/school-activities', 'v1'),
    ).toBeUndefined()
    expect(escolaDoFilho?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
    expect(escolaDoFilho?.authorize).toEqual({ statuses: ['active'] })
    expect(escolaDoFilho?.audit).toBeUndefined()
    const correcao = registry.resolve(
      'POST',
      `/institutions/family/children/${MATRICULA}/school-sync`,
      'v1',
    )?.route
    expect(correcao?.id).toBe('institutions-family-school-sync')
    expect(correcao?.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
    expect(correcao?.authorize).toEqual({ statuses: ['active'] })
    expect(correcao?.audit).toEqual({})
    expect(correcao?.maxBodyBytes).toBe(1024)
    // Revisão do lote F: a guarda de quem acompanha o perfil no auth, só pelo HMAC do institutions,
    // com o token interno do auth (a rota do auth recusa qualquer `x-auth-*`).
    const guarda = registry.resolve('POST', '/auth/internal/guardian-authorization', 'v1')?.route
    expect(guarda?.id).toBe('auth-internal-guardian-authorization')
    expect(guarda?.service).toBe('auth')
    expect(guarda?.auth).toEqual({
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['institutions'],
    })
    expect(guarda?.transforms).toEqual(authTransforms)
    expect(guarda?.maxBodyBytes).toBe(4 * 1024)
    expect(guarda?.rateLimit).toMatchObject({ max: 300, by: 'principal' })
    expect(registry.resolve('GET', '/auth/internal/guardian-authorization', 'v1')).toBeUndefined()
    // As leituras do members: só o HMAC do institutions, com o token do members.
    for (const [caminho, id, corpo] of [
      ['/members/internal/school-content/resolve', 'members-internal-school-content-resolve', 4096],
      [
        '/members/internal/school-content/attempts',
        'members-internal-school-content-attempts',
        16 * 1024,
      ],
    ] as const) {
      const rota = registry.resolve('POST', caminho, 'v1')?.route
      expect(rota?.id).toBe(id)
      expect(rota?.service).toBe('members')
      expect(rota?.auth).toEqual({
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['institutions'],
      })
      expect(rota?.transforms).toEqual(membersTransforms)
      expect(rota?.maxBodyBytes).toBe(corpo)
    }
    // Nada a mais: não se apaga atividade, recado nem aula; o recado não muda; a família não escreve.
    for (const [metodo, caminho] of [
      ['DELETE', atividade],
      ['GET', `${atividade}/open`],
      ['PATCH', `${atividade}/threads/${MATRICULA}/messages`],
      ['DELETE', `${atividade}/threads/${MATRICULA}`],
      ['DELETE', `${espaco}/sessions/${AULA_EM_SALA}`],
      ['GET', `${espaco}/sessions/${AULA_EM_SALA}`],
      ['POST', `/institutions/family/children/${MATRICULA}/school-messages`],
      ['POST', `/institutions/family/children/${MATRICULA}/school`],
      ['DELETE', `/institutions/family/children/${MATRICULA}/school`],
      ['GET', `/institutions/family/children/${MATRICULA}/school-sync`],
      ['GET', '/institutions/internal/class-sessions/status'],
      ['GET', '/members/internal/school-content/resolve'],
    ] as const)
      expect({ metodo, caminho, rota: registry.resolve(metodo, caminho, 'v1') }).toEqual({
        metodo,
        caminho,
        rota: undefined,
      })
  })

  test('E4: o aluno e o responsável do Kids não alcançam a atividade, os recados nem a aula em sala', () => {
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    const espaco = `/institutions/space/${ID}/school`
    for (const [metodo, caminho] of [
      ['GET', `${espaco}/activities`],
      ['POST', `${espaco}/activities/${TAREFA}/threads/${INSCRICAO}/messages`],
      ['POST', `${espaco}/classes/${TAREFA}/session`],
      ['GET', `/institutions/family/children/${INSCRICAO}/school-messages`],
      ['GET', `/institutions/family/children/${INSCRICAO}/school`],
      ['POST', `/institutions/family/children/${INSCRICAO}/school-sync`],
      ['POST', '/auth/internal/guardian-authorization'],
      ['POST', '/institutions/internal/class-sessions/status'],
      ['POST', '/members/internal/school-content/resolve'],
      ['POST', '/members/internal/school-content/attempts'],
    ] as const) {
      expect({
        metodo,
        caminho,
        crianca: kidsMayAccess(aluno, caminho, metodo, 'crianca'),
      }).toEqual({ metodo, caminho, crianca: false })
    }
  })

  test('o Kids nunca alcança as rotas das instituições, nem o convite', () => {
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
  // E4: o members pergunta a aula em sala aberta (a regra do Zappy, E6).
  const MEMBERS_SEGREDO = 'members-hmac-qa-segredo-16'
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
            { id: 'members', hmacSecret: MEMBERS_SEGREDO },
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

  test('cadastrar, editar e mexer em convites é só do admin', async () => {
    for (const [metodo, caminho] of [
      ['POST', base],
      ['PATCH', `${base}/${ID}`],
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

    // A claim `kids.parent` antiga (corte da área dos pais) é ilegível: a borda recusa o token
    // inteiro, antes de ir ao Auth.
    const kids = await pedir('POST', '/institutions/invitations/accept', 'customer', {
      kids: { kind: 'parent', sessionId: crypto.randomUUID(), authenticatedAt: 1 },
    })
    expect(kids.status).toBe(401)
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

  test('lote 14: o dono do perfil no auth é só do institutions; o funil não chega mais ao serviço', async () => {
    const corpo = JSON.stringify({ enrollmentId: INSCRICAO, accountId: ID })
    // E1: as rotas internas do funil saíram; nenhum consumidor chega a elas.
    for (const caminho of [
      '/institutions/internal/codes/lookup',
      '/institutions/internal/enrollments/check',
      '/institutions/internal/enrollments/confirm',
      '/institutions/internal/families/code-plan-eligibility',
    ]) {
      const res = await assinado('funnel', FUNIL_SEGREDO, caminho, corpo)
      expect(res.status).toBe(404)
      expect(encaminhado).toBeUndefined()
    }
    const caminho = '/auth/internal/profiles/ownership'
    const ok = await assinado('institutions', HMAC_SECRET, caminho, corpo)
    expect(ok.status).toBe(200)
    expect(encaminhado?.url).toBe('http://auth.local')
    expect(encaminhado?.headers.get('x-internal-token')).toBe(AUTH_TOKEN)
    expect(encaminhado?.headers.get('x-consumer-id')).toBe('institutions')
    expect((await assinado('funnel', FUNIL_SEGREDO, caminho, corpo)).status).toBe(403)
    expect(encaminhado).toBeUndefined()
  })
  test('lote 14: a inscrição pede conta ativa; a consulta do código saiu; o aluno do Kids não passa', async () => {
    const publica = await pedir('POST', '/institutions/codes/lookup')
    expect(publica.status).toBe(404)
    expect(encaminhado).toBeUndefined()

    expect((await pedir('GET', inscricoes)).status).toBe(401)
    expect(encaminhado).toBeUndefined()
    for (const [metodo, caminho] of [
      ['GET', inscricoes],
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

  test('E2: o espaço da escola leva o vínculo do token; o contrato pela equipe é do admin', async () => {
    const espaco = `/institutions/space/${ID}/school`
    for (const [metodo, caminho] of [
      ['GET', espaco],
      ['GET', `${espaco}/my-classes`],
      ['POST', `${espaco}/years`],
      ['PUT', `${espaco}/classes/${TAREFA}/teachers/${INSCRICAO}`],
      ['DELETE', `${espaco}/classes/${TAREFA}/teachers/${INSCRICAO}`],
    ] as const) {
      expect((await pedir(metodo, caminho)).status).toBe(401)
      expect(encaminhado).toBeUndefined()
      const gestao = await pedir(metodo, caminho, 'customer', {
        inst: [{ i: ID, k: 'escola', r: 'gestao' }],
      })
      expect({ caminho, status: gestao.status }).toEqual({ caminho, status: 200 })
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
      expect(encaminhado?.headers.get('x-auth-institutions')).toBe(`${ID}:escola:gestao`)
    }
    const contratos = `${base}/${ID}/contracts`
    expect((await pedir('POST', contratos, 'customer')).status).toBe(403)
    expect((await pedir('POST', contratos, 'staff')).status).toBe(403)
    expect(encaminhado).toBeUndefined()
    expect((await pedir('POST', contratos, 'admin')).status).toBe(200)
    expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
    expect((await pedir('GET', `${base}/${ID}/school`, 'staff')).status).toBe(200)
  })

  test('E3: os alunos e a planilha levam o vínculo do token até o serviço; sem login, 401', async () => {
    const espaco = `/institutions/space/${ID}/school`
    for (const [metodo, caminho] of [
      ['GET', `${espaco}/students`],
      ['POST', `${espaco}/imports`],
      ['POST', `${espaco}/enrollments/${INSCRICAO}/move`],
      ['GET', `${espaco}/years/${TAREFA}/export`],
    ] as const) {
      expect((await pedir(metodo, caminho)).status).toBe(401)
      expect(encaminhado).toBeUndefined()
      const coordenacao = await pedir(metodo, caminho, 'customer', {
        inst: [{ i: ID, k: 'escola', r: 'coordenacao' }],
      })
      expect({ caminho, status: coordenacao.status }).toEqual({ caminho, status: 200 })
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
      expect(encaminhado?.headers.get('x-auth-institutions')).toBe(`${ID}:escola:coordenacao`)
    }
  })

  test('E4: o espaço leva o vínculo; só o members pergunta a aula em sala; só o institutions lê o conteúdo', async () => {
    const espaco = `/institutions/space/${ID}/school`
    for (const [metodo, caminho] of [
      ['GET', `${espaco}/activities`],
      ['POST', `${espaco}/activities`],
      ['POST', `${espaco}/activities/${TAREFA}/threads/${INSCRICAO}/messages`],
      ['POST', `${espaco}/classes/${TAREFA}/session`],
    ] as const) {
      expect((await pedir(metodo, caminho)).status).toBe(401)
      expect(encaminhado).toBeUndefined()
      const professor = await pedir(metodo, caminho, 'customer', {
        inst: [{ i: ID, k: 'escola', r: 'professor' }],
      })
      expect({ caminho, status: professor.status }).toEqual({ caminho, status: 200 })
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
      expect(encaminhado?.headers.get('x-auth-institutions')).toBe(`${ID}:escola:professor`)
    }
    // A aula em sala aberta (E6): só o consumidor members, com o token interno do serviço.
    const status = '/institutions/internal/class-sessions/status'
    const corpo = JSON.stringify({ institutionId: ID, classId: TAREFA })
    const ok = await assinado('members', MEMBERS_SEGREDO, status, corpo)
    expect(ok.status).toBe(200)
    expect(encaminhado?.url).toBe(env.INSTITUTIONS_URL)
    expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
    expect(encaminhado?.headers.get('x-consumer-id')).toBe('members')
    for (const [consumidor, segredo] of [
      ['institutions', HMAC_SECRET],
      ['outro', OUTRO_CONSUMIDOR],
    ] as const) {
      expect((await assinado(consumidor, segredo, status, corpo)).status).toBe(403)
      expect(encaminhado).toBeUndefined()
    }
    expect((await pedir('POST', status, 'admin')).status).toBe(401)
    expect(encaminhado).toBeUndefined()
    // O conteúdo e as tentativas no members: só o consumidor institutions.
    for (const caminho of [
      '/members/internal/school-content/resolve',
      '/members/internal/school-content/attempts',
    ]) {
      const leitura = await assinado('institutions', HMAC_SECRET, caminho, '{}')
      expect({ caminho, status: leitura.status }).toEqual({ caminho, status: 200 })
      expect(encaminhado?.url).toBe('http://members.local')
      expect(encaminhado?.headers.get('x-internal-token')).toBe(MEMBERS_TOKEN)
      expect((await assinado('members', MEMBERS_SEGREDO, caminho, '{}')).status).toBe(403)
      expect(encaminhado).toBeUndefined()
    }
    // A família: conta ativa; o aluno do Kids é recusado pela política.
    const familia = `/institutions/family/children/${INSCRICAO}/school-messages`
    expect((await pedir('GET', familia)).status).toBe(401)
    expect((await pedir('GET', familia, 'customer')).status).toBe(200)
    expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
  })
})
