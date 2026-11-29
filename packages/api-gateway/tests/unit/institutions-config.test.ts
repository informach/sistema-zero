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

function montar() {
  const montado = institutionsGatewayFromEnv(env, resilience, () => {}, { authTransforms })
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
        'auth-internal-institution-links-save',
        'auth-internal-institution-links-end',
        'auth-internal-institution-links-check',
        'messaging-send',
      ],
    })
    // Toda rota da lista existe (as três daqui e o envio do Messaging da config real).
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
      ['POST', '/auth/internal/institution-links', 'auth-internal-institution-links-save'],
      [
        'POST',
        `/auth/internal/institution-links/${VINCULO}/end`,
        'auth-internal-institution-links-end',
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
      '/auth/internal/institution-links',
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
          },
          routes: [
            ...montado.routes,
            { ...envio, transforms: [] },
            { ...comprador, transforms: [] },
          ],
          consumers: [
            ...(montado.consumer ? [montado.consumer] : []),
            { id: 'outro', hmacSecret: OUTRO_CONSUMIDOR },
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
      '/auth/internal/institution-links',
      corpo,
    )
    expect(gravar.status).toBe(200)
    expect(encaminhado?.url).toBe('http://auth.local')
    expect(encaminhado?.headers.get('x-internal-token')).toBe(AUTH_TOKEN)
    expect(encaminhado?.headers.get('x-consumer-id')).toBe('institutions')

    const encerrar = await assinado(
      'institutions',
      HMAC_SECRET,
      `/auth/internal/institution-links/${VINCULO}/end`,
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
      '/auth/internal/institution-links',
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
})
