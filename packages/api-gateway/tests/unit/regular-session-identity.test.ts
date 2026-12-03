import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createClaimsUserResolver } from '../../src/application/auth/claims-user-resolver'
import {
  injectIdentityHeaders,
  redactHeaders,
  stripIdentityHeaders,
} from '../../src/infrastructure/proxy/header-rules'

const resolver = createClaimsUserResolver(),
  sid = randomUUID(),
  userId = randomUUID(),
  claims = {
    email: 'admin@example.test',
    firstName: 'Equipe',
    lastName: 'Teste',
    role: 'admin',
    status: 'active',
    sid,
  }
const resolve = (patch: Record<string, unknown> = {}) =>
  resolver.resolve({ kind: 'jwt', subject: userId, claims: { ...claims, ...patch } })

test('borda propaga SID regular assinado, retira entrada forjada e redige diagnóstico', async () => {
  const user = await resolve()
  expect(user?.regularSessionId).toBe(sid)
  if (!user) throw new Error('Identidade esperada')
  const headers = new Headers({ 'x-auth-regular-session-id': randomUUID() })
  injectIdentityHeaders(headers, user)
  expect(headers.get('x-auth-regular-session-id')).toBe(sid)
  expect(JSON.stringify(redactHeaders(headers))).not.toContain(sid)
  stripIdentityHeaders(headers)
  expect(headers.has('x-auth-regular-session-id')).toBe(false)
})

test('SID não é inferido nem herdado por identidade Kids, suporte, perfil ou desktop', async () => {
  for (const patch of [
    { sid: undefined },
    { sid: 'invalid' },
    { sid: null },
    { kids: { kind: 'parent', sessionId: randomUUID(), authenticatedAt: 1796150000 } },
    { kids: null },
    { desktop: { app: 'marketing', deviceId: randomUUID(), sessionId: randomUUID() } },
    { desktop: null },
    { act: { sub: randomUUID() } },
    { act: null },
    { pfl: { accountId: userId } },
    { pfl: null },
  ])
    expect((await resolve(patch))?.regularSessionId).toBeUndefined()
})
