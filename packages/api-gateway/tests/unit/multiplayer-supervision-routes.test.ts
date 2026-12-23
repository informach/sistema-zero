import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { KidsSessionClaim } from '@sistemazero/core/security'
import { guestMayAccess } from '../../src/application/auth/guest-access-policy'
import { kidsMayAccess } from '../../src/application/auth/kids-access-policy'
import { gatewayConfigSchema } from '../../src/infrastructure/config/gateway-config.schema'
import { multiplayerGatewayFromEnv } from '../../src/infrastructure/config/multiplayer-routes'

const TOKEN = 'token-interno-de-teste-da-borda-0001'
const resilience = {
  loadBalancer: 'round-robin' as const,
  timeoutMs: 15_000,
  circuitBreaker: { enabled: true, failureRate: 0.5, minThroughput: 20, cooldownMs: 10_000 },
  retry: { maxRetries: 1, baseDelayMs: 50, maxDelayMs: 1_000 },
}
const env = {
  MULTIPLAYER_URL: 'http://multiplayer.railway.internal:3019',
  MULTIPLAYER_INTERNAL_TOKEN: TOKEN,
  MULTIPLAYER_SOCKET_ORIGINS: 'https://kids.staging.sistemazero.test',
}

function supervision() {
  const multiplayer = multiplayerGatewayFromEnv(env, resilience, () => {})
  if (!multiplayer) throw new Error('borda do Multiplayer ausente')
  return multiplayer
}

describe('MP-47: a borda das salas da criança para o responsável', () => {
  test('ler por GET e agir por POST, conta ativa, token interno, sem nova tentativa', () => {
    const { supervision: routes } = supervision()
    const guardian = routes.filter((route) => route.id?.startsWith('multiplayer-guardian-'))
    expect(guardian.map((route) => [route.id, route.methods, route.pathPattern])).toEqual([
      ['multiplayer-guardian-rooms', ['GET'], '/multiplayer/v1/guardian/children/:profileId/rooms'],
      [
        'multiplayer-guardian-room-action',
        ['POST'],
        '/multiplayer/v1/guardian/children/:profileId/rooms/:roomId/:action',
      ],
    ])
    for (const route of guardian) {
      expect(route.auth).toEqual({ required: true, mode: 'any', strategies: ['jwt'] })
      expect(route.authorize).toEqual({ statuses: ['active'] })
      expect(route.retries).toBe(0)
      expect(route.maxBodyBytes).toBe(4096)
      expect(route.rateLimit?.by).toBe('principal')
      expect(route.transforms).toContainEqual({
        type: 'header-inject',
        options: { headers: { 'x-internal-token': TOKEN } },
      })
      expect(route.transforms).toContainEqual({
        type: 'path-rewrite',
        options: { stripPrefix: '/multiplayer' },
      })
    }
  })

  test('as rotas da supervisão passam pela validação da config da borda', () => {
    const multiplayer = supervision()
    const parsed = gatewayConfigSchema.safeParse({
      services: { multiplayer: multiplayer.service },
      routes: [...multiplayer.routes, ...multiplayer.supervision],
    })
    expect(parsed.success).toBe(true)
  })

  test('a criança (aluno e crachá) e o convidado não alcançam as rotas do responsável', () => {
    const claims: KidsSessionClaim[] = [
      { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
      {
        kind: 'school',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        institutionId: randomUUID(),
        badgeId: randomUUID(),
      },
    ]
    const child = randomUUID()
    const room = randomUUID()
    const paths = [
      `/multiplayer/v1/guardian/children/${child}/rooms`,
      `/multiplayer/v1/guardian/children/${child}/rooms/${room}/close`,
      `/multiplayer/v1/guardian/children/${child}/rooms/${room}/remove`,
    ]
    for (const path of paths)
      for (const method of ['GET', 'POST']) {
        for (const claim of claims)
          expect({
            kind: claim.kind,
            path,
            method,
            ok: kidsMayAccess(claim, path, method, child),
          }).toEqual({ kind: claim.kind, path, method, ok: false })
        expect({ path, method, guest: guestMayAccess(path, method) }).toEqual({
          path,
          method,
          guest: false,
        })
      }
  })
})
