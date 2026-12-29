import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

test('fontes de saída são consumidor/purpose próprios; humanos continuam READ TEAM e WRITE ADMIN', () => {
  const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
  const source = registry.resolve('POST', '/auth/internal/own-regular-session', 'v1')?.route
  expect(source?.id).toBe('auth-early-exit-own-session')
  expect(source?.auth).toMatchObject({
    strategies: ['hmac'],
    allowedConsumers: ['funnel', 'referrals', 'payments', 'ai'],
  })
  const intent = registry.resolve('POST', '/funnel/internal/family-early-exit-intents', 'v1')?.route
  expect(intent?.auth).toMatchObject({ strategies: ['hmac'], allowedConsumers: ['members'] })
  expect(
    registry.resolve('GET', '/funnel/internal/family-early-exit-intents', 'v1'),
  ).toBeUndefined()
  expect(
    registry.resolve('POST', '/funnel/internal/family-early-exits/early-exits', 'v1')?.route
      .authorize,
  ).toMatchObject({ roles: ['superadmin', 'admin', 'staff'], statuses: ['active'] })
  expect(
    registry.resolve('POST', '/funnel/internal/family-early-exits/early-exit', 'v1')?.route
      .authorize,
  ).toMatchObject({ roles: ['superadmin', 'admin'], statuses: ['active'] })
  expect(
    registry.resolve('POST', '/funnel/internal/family-early-exits/early-exit-resume', 'v1')?.route
      .timeoutMs,
  ).not.toBe(45000)
})
