import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('autoedição conserva Bearer, origem interna e limites por principal com rotas exatas', () => {
  const routes = (config.routes ?? []).map((route) => routeConfigSchema.parse(route)),
    registry = new RouteRegistry(routes)
  for (const method of ['GET', 'PATCH']) {
    const route = routes.find((route) => route.id === `auth-kids-profile-${method.toLowerCase()}`)
    expect(route?.pathPattern).toBe('/auth/kids/profile/details')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.upstreamAuth).toBe('passthrough')
    expect(route?.rateLimit?.by).toBe('principal')
    expect(registry.resolve(method, '/auth/kids/profile/details', '1')?.route.id).toBe(route?.id)
  }
})

test('autoedição é do aluno, limitada a GET/PATCH e não abre destinos escolhidos pelo cliente', () => {
  const student = {
      kind: 'student' as const,
      sessionId: crypto.randomUUID(),
      grantId: crypto.randomUUID(),
      deviceId: crypto.randomUUID(),
    },
    parent = { kind: 'parent' as const, sessionId: crypto.randomUUID(), authenticatedAt: 1 }
  for (const method of ['GET', 'PATCH']) {
    expect(kidsMayAccess(student, '/auth/kids/profile/details', method, 'perfil')).toBe(true)
    expect(kidsMayAccess(parent, '/auth/kids/profile/details', method, 'conta')).toBe(false)
  }
  for (const method of ['POST', 'PUT', 'DELETE'])
    expect(kidsMayAccess(student, '/auth/kids/profile/details', method, 'perfil')).toBe(false)
  expect(kidsMayAccess(student, '/auth/kids/profile/details/outro', 'PATCH', 'perfil')).toBe(false)
})
