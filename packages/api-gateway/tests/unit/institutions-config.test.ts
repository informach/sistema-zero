import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { SignJWT } from 'jose'
import realConfig from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { type Application, createApplication } from '../../src/composition-root'
import { loadEnv } from '../../src/infrastructure/config/env'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { institutionsGatewayFromEnv } from '../../src/infrastructure/config/institutions-routes'
import { loadGatewayConfig } from '../../src/infrastructure/config/load-gateway-config'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'
import { fakeForwarder } from '../helpers'

const TOKEN = 'institutions-internal-qa-token'
const resilience = { timeoutMs: 15_000 }
const env = {
  INSTITUTIONS_URL: 'http://institutions.local:3016',
  INSTITUTIONS_INTERNAL_TOKEN: TOKEN,
  NODE_ENV: 'production',
}
const base = '/institutions/admin/institutions'
const ID = '11111111-1111-4111-8111-111111111111'

function montar() {
  const montado = institutionsGatewayFromEnv(env, resilience, () => {})
  if (!montado) throw new Error('com a URL e o token o serviço deveria existir')
  return montado
}

describe('Instituições no gateway', () => {
  test('sem INSTITUTIONS_URL o gateway não ganha serviço nem rota', () => {
    // A config real só é conferida sem a variável no ambiente (um `.env` local pode ligá-la).
    if (!process.env.INSTITUTIONS_URL) {
      expect(realConfig.services.institutions).toBeUndefined()
      expect(realConfig.routes.some((r) => r.pathPattern.startsWith('/institutions'))).toBe(false)
      expect(realConfig.routes.some((r) => r.service === 'institutions')).toBe(false)
    }
    expect(institutionsGatewayFromEnv({}, resilience)).toBeUndefined()
    expect(institutionsGatewayFromEnv({ INSTITUTIONS_URL: '   ' }, resilience)).toBeUndefined()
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
    // Token curto não derruba a borda: só desliga estas rotas (teste acima).
    expect(loadEnv({ INSTITUTIONS_INTERNAL_TOKEN: 'curto' }).INSTITUTIONS_INTERNAL_TOKEN).toBe(
      'curto',
    )
    expect(loadEnv({ INSTITUTIONS_INTERNAL_TOKEN: TOKEN }).INSTITUTIONS_INTERNAL_TOKEN).toBe(TOKEN)
  })

  test('com a URL, a config valida e cada rota resolve com o papel certo', async () => {
    const montado = montar()
    expect(montado.service.upstreamGroups.default).toEqual([
      { url: env.INSTITUTIONS_URL, healthCheckPath: '/readyz' },
    ])
    // A config do serviço sozinha passa pelas mesmas validações do boot...
    await loadGatewayConfig(loadEnv({ JWT_HS256_SECRET: 'j'.repeat(40) }), {
      services: { institutions: montado.service },
      routes: montado.routes,
    })
    // ...e, junto das rotas reais, não colide com nenhuma delas.
    const ids = new Set(realConfig.routes.map((r) => r.id))
    expect(montado.routes.filter((r) => ids.has(r.id))).toEqual([])
    const registry = new RouteRegistry(
      [...realConfig.routes, ...montado.routes].map((r) => routeConfigSchema.parse(r)),
    )
    const equipe = [...TEAM_ROLES]
    const admins = [...TEAM_ADMIN_ROLES]
    const esperado = [
      ['GET', base, 'institutions-admin-list', equipe, false],
      ['GET', `${base}/${ID}`, 'institutions-admin-get', equipe, false],
      ['POST', base, 'institutions-admin-create', admins, true],
      ['PATCH', `${base}/${ID}`, 'institutions-admin-update', admins, true],
      ['POST', `${base}/${ID}/codes`, 'institutions-admin-codes-create', admins, true],
      ['POST', `${base}/${ID}/entries`, 'institutions-admin-entries-create', equipe, true],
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
    ] as const)
      expect(registry.resolve(metodo, caminho, 'v1')).toBeUndefined()
  })

  test('o Kids nunca alcança as rotas das instituições', () => {
    const responsavel: KidsSessionClaim = { kind: 'parent', sessionId: 'qa', authenticatedAt: 1 }
    const aluno: KidsSessionClaim = {
      kind: 'student',
      sessionId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
    }
    for (const caminho of [base, `${base}/${ID}`, `${base}/${ID}/entries`]) {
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
  let app: Application
  let encaminhado: { path: string; headers: Headers } | undefined

  function assinar(role: string): Promise<string> {
    return new SignJWT({
      email: 'equipe@example.com',
      firstName: 'Equipe',
      lastName: 'Teste',
      role,
      status: 'active',
    })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(`user-${role}`)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt()
      .setExpirationTime('5m')
      .sign(new TextEncoder().encode(SECRET))
  }

  async function pedir(metodo: string, caminho: string, role?: string) {
    encaminhado = undefined
    const headers: Record<string, string> = { 'x-internal-token': 'forjado-pelo-cliente' }
    if (role) headers.authorization = `Bearer ${await assinar(role)}`
    if (metodo !== 'GET') headers['content-type'] = 'application/json'
    return app.handle(
      new Request(`http://gw.local${caminho}`, {
        method: metodo,
        headers,
        body: metodo === 'GET' ? undefined : JSON.stringify({ motivo: 'conferência' }),
      }),
    )
  }

  beforeAll(async () => {
    const montado = montar()
    app = await createApplication(
      loadEnv({
        JWT_HS256_SECRET: SECRET,
        JWT_ISSUER: ISSUER,
        JWT_AUDIENCE: AUDIENCE,
        LOG_LEVEL: 'error',
      }),
      {
        rawConfig: { services: { institutions: montado.service }, routes: montado.routes },
        forwarder: fakeForwarder((req) => {
          encaminhado = { path: req.path, headers: req.headers }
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
    ] as const) {
      const res = await pedir(metodo, caminho, 'staff')
      expect(res.status).toBe(200)
      expect(encaminhado?.path).toBe(caminho)
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
      expect(encaminhado?.headers.get('x-auth-user-role')).toBe('staff')
    }
  })

  test('cadastrar, editar e gerar código é só do admin', async () => {
    for (const [metodo, caminho] of [
      ['POST', base],
      ['PATCH', `${base}/${ID}`],
      ['POST', `${base}/${ID}/codes`],
    ] as const) {
      expect((await pedir(metodo, caminho, 'staff')).status).toBe(403)
      expect(encaminhado).toBeUndefined()
      expect((await pedir(metodo, caminho, 'admin')).status).toBe(200)
      expect(encaminhado?.headers.get('x-internal-token')).toBe(TOKEN)
    }
  })

  test('cliente comum e quem não está logado não passam', async () => {
    expect((await pedir('GET', base, 'customer')).status).toBe(403)
    expect((await pedir('GET', base)).status).toBe(401)
    expect(encaminhado).toBeUndefined()
  })
})
