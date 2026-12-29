import { describe, expect, test } from 'bun:test'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import realConfig from '../../gateway.config'
import { AI_GATEWAY_CONSUMERS, aiGatewayFromEnv } from '../../src/infrastructure/config/ai-routes'
import { loadEnv } from '../../src/infrastructure/config/env'
import {
  routeConfigSchema,
  serviceConfigSchema,
} from '../../src/infrastructure/config/gateway-config.schema'
import { loadGatewayConfig } from '../../src/infrastructure/config/load-gateway-config'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const env = {
  AI_URL: 'http://ai.railway.internal:3017',
  AI_INTERNAL_TOKEN: 'ai-internal-qa-token-16',
  NODE_ENV: 'production',
}
const resilience = {
  timeoutMs: 15_000,
  retry: { maxRetries: 1, baseDelayMs: 50, maxDelayMs: 1_000 },
}

function montar() {
  const montado = aiGatewayFromEnv(env, resilience, () => {})
  if (!montado) throw new Error('com a URL e o token o serviço deveria existir')
  return montado
}

describe('Serviço de IA no gateway', () => {
  test('sem AI_URL (ou com token curto) não existe serviço nem rota', () => {
    const avisos: string[] = []
    expect(aiGatewayFromEnv({}, resilience, (m) => avisos.push(m))).toBeNull()
    expect(
      aiGatewayFromEnv({ ...env, AI_INTERNAL_TOKEN: 'curto' }, resilience, (m) => avisos.push(m)),
    ).toBeNull()
    expect(
      aiGatewayFromEnv({ ...env, AI_URL: 'http://localhost:3017' }, resilience, (m) =>
        avisos.push(m),
      ),
    ).toBeNull()
    expect(avisos).toHaveLength(2)
    if (!process.env.AI_URL) {
      expect(realConfig.services.ai).toBeUndefined()
      expect(realConfig.routes.some((r) => r.service === 'ai')).toBe(false)
    }
  })

  test('com AI_URL a config passa pelas MESMAS validações do boot (tetos de corpo e de prazo)', async () => {
    const { service, routes } = montar()
    await loadGatewayConfig(loadEnv({ JWT_HS256_SECRET: 'j'.repeat(40) }), {
      services: { ai: service },
      routes,
      consumers: [],
    })
  })

  test('sem nova tentativa (repetir cobraria duas vezes) e prazo longo para a IA', () => {
    const { service } = montar()
    const parsed = serviceConfigSchema.parse(service)
    expect(parsed.retry.maxRetries).toBe(0)
    expect(parsed.timeoutMs).toBeGreaterThanOrEqual(180_000)
  })

  test('rotas internas só para os consumidores HMAC, com o token interno injetado', () => {
    const { routes } = montar()
    const registry = new RouteRegistry(
      [...realConfig.routes, ...routes].map((r) => routeConfigSchema.parse(r)),
    )
    for (const [method, path] of [
      ['POST', '/ai/internal/complete'],
      ['POST', '/ai/internal/transcribe'],
      ['POST', '/ai/internal/generations/lookup'],
      ['GET', '/ai/internal/status'],
    ] as const) {
      const route = registry.resolve(method, path, 'v1')?.route
      expect(route?.service).toBe('ai')
      const auth = route?.auth
      if (!auth || auth === 'public') throw new Error(`rota ${path} sem autenticação`)
      expect(auth.strategies).toEqual(['hmac'])
      expect(auth.allowedConsumers).toEqual([...AI_GATEWAY_CONSUMERS])
      expect(route?.transforms?.[0]).toEqual({
        type: 'header-inject',
        options: { headers: { 'x-internal-token': env.AI_INTERNAL_TOKEN } },
      })
    }
  })

  test('Admin: equipe lê, só admin grava (com auditoria)', () => {
    const { routes } = montar()
    const registry = new RouteRegistry(
      [...realConfig.routes, ...routes].map((r) => routeConfigSchema.parse(r)),
    )
    const read = registry.resolve('GET', '/ai/admin/spend', 'v1')?.route
    expect(read?.authorize?.roles).toEqual([...TEAM_ROLES])
    expect(registry.resolve('GET', '/ai/admin/settings', 'v1')?.route.id).toBe('ai-admin-read')
    const write = registry.resolve('PUT', '/ai/admin/settings', 'v1')?.route
    expect(write?.authorize?.roles).toEqual([...TEAM_ADMIN_ROLES])
    expect(write?.audit?.action).toBe('ai.settings.update')
    expect(registry.resolve('PUT', '/ai/admin/spend', 'v1')).toBeUndefined()
  })
})
