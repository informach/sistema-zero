import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import realConfig from '../../gateway.config'
import { guestMayAccess } from '../../src/application/auth/guest-access-policy'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { routeConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { RouteRegistry } from '../../src/infrastructure/routing/route-registry'

/**
 * MP-48 (28/12/2026): a fila das publicações do Multiplayer no Admin. O estado de revisão das
 * publicações do Mural pelo `playId` é leitura da equipe; aprovar e retirar são as ações que o Hub
 * já tinha, agora com rota própria (só a moderação) e registradas na Auditoria do Admin.
 */
const registry = new RouteRegistry(realConfig.routes.map((route) => routeConfigSchema.parse(route)))
const id = randomUUID()

test('ler o estado das publicações é da equipe, sem auditoria', () => {
  const route = registry.resolve('GET', '/hub/admin/showcase-plays', 'v1')?.route
  expect(route?.id).toBe('hub-admin-showcase-plays')
  expect(route?.service).toBe('hub')
  expect(route?.authorize).toEqual({ roles: [...TEAM_ROLES], statuses: ['active'] })
  expect(route?.audit).toBeUndefined()
})

test('aprovar e retirar pedem a moderação e vão para a Auditoria', () => {
  for (const action of ['approve', 'hide'] as const) {
    const route = registry.resolve('POST', `/hub/admin/threads/${id}/${action}`, 'v1')?.route
    expect(route?.id).toBe(`hub-admin-thread-${action}`)
    expect(route?.authorize).toEqual({ roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] })
    expect(route?.audit).toEqual({})
    // O mesmo token interno e o mesmo balde do curinga de escrita do Hub.
    const wildcard = registry.resolve('POST', `/hub/admin/threads/${id}/reject`, 'v1')?.route
    expect(wildcard?.id).toBe('hub-admin-write')
    expect(route?.transforms).toEqual(wildcard?.transforms)
    expect(route?.rateLimit?.bucketId).toBe('hub-admin-write')
  }
  // A equipe sem moderação, o cliente e o professor não passam.
  for (const role of ['staff', 'customer', 'professor'])
    expect(
      registry.resolve('POST', `/hub/admin/threads/${id}/hide`, 'v1')?.route.authorize?.roles,
    ).not.toContain(role)
})

test('a criança e o convidado não alcançam a fila nem as ações', () => {
  const claim: KidsSessionClaim = {
    kind: 'student',
    sessionId: randomUUID(),
    deviceId: randomUUID(),
    grantId: randomUUID(),
  }
  for (const [method, path] of [
    ['GET', '/hub/admin/showcase-plays'],
    ['POST', `/hub/admin/threads/${id}/approve`],
    ['POST', `/hub/admin/threads/${id}/hide`],
  ] as const) {
    expect(kidsMayAccess(claim, path, method, id)).toBe(false)
    expect(guestMayAccess(path, method)).toBe(false)
  }
})
