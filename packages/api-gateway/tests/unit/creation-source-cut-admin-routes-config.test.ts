import { expect, test } from 'bun:test'
import config from '../../gateway.config'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/** Virada das criações, lote V7b-admin: a página "Virada das criações" do Admin. */
const registry = new RouteRegistry(config.routes.map((route) => routeConfigSchema.parse(route)))
const base = '/members/admin/creation-source-cut'

test('só a administração lê e conduz a virada, com auditoria nas escritas e o prazo dos passos longos', () => {
  for (const [method, path, id] of [
    ['GET', '/inventory', 'members-admin-creation-source-cut-inventory'],
    ['GET', '/status', 'members-admin-creation-source-cut-status'],
    ['POST', '/steps/freeze/preview', 'members-admin-creation-source-cut-preview'],
    ['POST', '/steps/import/apply', 'members-admin-creation-source-cut-apply'],
    ['POST', '/steps/qualify/apply', 'members-admin-creation-source-cut-apply'],
  ] as const) {
    const route = registry.resolve(method, `${base}${path}`, 'v1')?.route
    expect(route?.id).toBe(id)
    expect(route?.service).toBe('members')
    expect(route?.auth).toMatchObject({ required: true, strategies: ['jwt'] })
    expect(route?.authorize?.roles).toEqual(['superadmin', 'admin'])
    expect(route?.authorize?.statuses).toEqual(['active'])
    expect(route?.rateLimit?.by).toBe('principal')
    if (method === 'GET') expect(route?.audit).toBeUndefined()
    else expect(route?.audit).toBeDefined()
  }
  expect(registry.resolve('POST', `${base}/steps/import/apply`, 'v1')?.route).toMatchObject({
    maxBodyBytes: 4_194_304,
    timeoutMs: 120_000,
  })
  expect(registry.resolve('POST', `${base}/steps/freeze/preview`, 'v1')?.route).toMatchObject({
    maxBodyBytes: 1_024,
    timeoutMs: 120_000,
  })
  for (const [method, path] of [
    ['DELETE', '/steps/freeze/apply'],
    ['GET', '/steps/freeze/apply'],
    ['POST', '/inventory'],
    ['PUT', '/status'],
  ] as const)
    expect(registry.resolve(method, `${base}${path}`, 'v1')).toBeUndefined()
  // A rota privada dos bytes segue fora da borda.
  expect(
    registry.resolve('POST', '/members/internal/creation-source-cut/objects/claim', 'v1'),
  ).toBeUndefined()
})

test('nem o responsável nem o aluno alcançam a virada pela sessão do Kids', () => {
  const sessionId = crypto.randomUUID()
  for (const path of [`${base}/status`, `${base}/steps/activate/apply`]) {
    for (const claim of [
      {
        kind: 'student' as const,
        sessionId,
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
    ])
      expect(kidsMayAccess(claim, path, 'POST', crypto.randomUUID())).toBe(false)
  }
})
