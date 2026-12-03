import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  FamilyAuthorityDecision,
  FamilyAuthorityRequest,
} from '@sistemazero/core/family-identity'
import { createFamilyAuthorityHttpGateway } from '../src/infrastructure/gateways/family-authority-http.gateway'

const now = new Date('2026-12-01T12:00:00.000Z')
const request: FamilyAuthorityRequest = {
  actor: { userId: randomUUID(), sessionId: randomUUID() },
  familyId: randomUUID(),
  permission: 'manage_family',
}
const frame: FamilyAuthorityDecision = {
  ...request,
  allowed: true,
  familyVersion: 1,
  checkedAt: now.toISOString(),
  validUntil: new Date(now.getTime() + 2_000).toISOString(),
}

test('D2 gateway correlaciona a consulta e envia somente o token privado, sem cache', async () => {
  const port = createFamilyAuthorityHttpGateway({
    baseUrl: 'http://auth.test',
    internalToken: 'token-de-teste',
    clock: () => now,
    async fetchImpl(url, init) {
      expect(String(url)).toBe('http://auth.test/auth/internal/family-authority')
      expect(init?.headers).toEqual({
        'content-type': 'application/json',
        'x-internal-token': 'token-de-teste',
      })
      expect(JSON.parse(String(init?.body))).toEqual(request)
      expect(init?.cache).toBe('no-store')
      return Response.json(frame)
    },
  })
  expect(await port.authorize(request)).toEqual(frame)
})

test('D2 gateway recusa prazo futuro/vencido, clock recuado, eco trocado e falha de dependência', async () => {
  for (const scenario of [
    'future',
    'expired',
    'backward',
    'family',
    'actor',
    'session',
    'permission',
    'unavailable',
    'invalid',
  ] as const) {
    let calls = 0
    const port = createFamilyAuthorityHttpGateway({
      baseUrl: 'http://auth.test',
      internalToken: 'token-de-teste',
      clock: () => new Date(now.getTime() - (scenario === 'backward' && calls++ > 0 ? 1 : 0)),
      async fetchImpl() {
        if (scenario === 'unavailable') return new Response('', { status: 503 })
        if (scenario === 'invalid') return Response.json({ allowed: true })
        return Response.json({
          ...frame,
          ...(scenario === 'future'
            ? {
                checkedAt: new Date(now.getTime() + 60_000).toISOString(),
                validUntil: new Date(now.getTime() + 62_000).toISOString(),
              }
            : {}),
          ...(scenario === 'expired'
            ? {
                checkedAt: new Date(now.getTime() - 2_000).toISOString(),
                validUntil: now.toISOString(),
              }
            : {}),
          ...(scenario === 'family' ? { familyId: randomUUID() } : {}),
          ...(scenario === 'actor' ? { actor: { ...request.actor, userId: randomUUID() } } : {}),
          ...(scenario === 'session'
            ? { actor: { ...request.actor, sessionId: randomUUID() } }
            : {}),
          ...(scenario === 'permission' ? { permission: 'manage_billing' } : {}),
        })
      },
    })
    expect(
      await port.authorize(request).then(
        () => null,
        (cause) => cause.code,
      ),
    ).toBe('PARENT_AUTHORITY_UNAVAILABLE')
  }
})
