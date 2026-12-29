import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const id = '11111111-1111-4111-8111-111111111111'
test('os certificados do próprio aluno exigem sessão ativa e não pertencem ao tablet escolar', () => {
  for (const path of ['/members/certificates', `/members/certificates/${id}/export`]) {
    const route = registry.resolve('GET', path, 'v1')?.route
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.rateLimit?.by).toBe('principal')
    expect(registry.resolve('POST', path, 'v1')?.route).toBeUndefined()
    expect(
      kidsMayAccess({ kind: 'student', sessionId: id, deviceId: id, grantId: id }, path, 'GET', id),
    ).toBe(true)
    expect(
      kidsMayAccess(
        { kind: 'school', sessionId: id, deviceId: id, badgeId: id, institutionId: id },
        path,
        'GET',
        id,
      ),
    ).toBe(false)
  }
})
