import { expect, test } from 'bun:test'
import {
  OwnRegularSessionRequestSchema,
  OwnRegularSessionScopeSchema,
} from '../src/account-session'

const request = {
  purpose: 'own_regular_session',
  actor: {
    userId: '11111111-1111-4111-8111-111111111111',
    sessionId: '22222222-2222-4222-8222-222222222222',
  },
}
const frame = {
  state: 'resolved',
  request,
  accountId: request.actor.userId,
  role: 'customer',
  userVersion: 0,
  checkedAt: '2026-12-11T15:00:00.000Z',
  validUntil: '2026-12-11T15:00:02.000Z',
}

test('fatos de autenticação são opt-in, correlacionados e não substituem papel ou licença', () => {
  const inspect = { ...request, includeAuthentication: true }
  const authentication = { authenticatedAt: '2026-12-11T14:59:00.000Z', passwordSet: true }
  expect(OwnRegularSessionRequestSchema.safeParse(inspect).success).toBe(true)
  expect(OwnRegularSessionScopeSchema.safeParse(frame).success).toBe(true)
  expect(OwnRegularSessionScopeSchema.safeParse({ ...frame, authentication }).success).toBe(false)
  expect(OwnRegularSessionScopeSchema.safeParse({ ...frame, request: inspect }).success).toBe(false)
  expect(
    OwnRegularSessionScopeSchema.safeParse({ ...frame, request: inspect, authentication }).success,
  ).toBe(true)
  expect(
    OwnRegularSessionScopeSchema.safeParse({
      ...frame,
      request: inspect,
      authentication: { authenticatedAt: null, passwordSet: false },
    }).success,
  ).toBe(true)
  expect(
    OwnRegularSessionScopeSchema.safeParse({
      ...frame,
      request: inspect,
      authentication: { ...authentication, authenticatedAt: '2026-12-11T15:00:01.000Z' },
    }).success,
  ).toBe(false)
  expect(OwnRegularSessionRequestSchema.safeParse({ ...inspect, authentication }).success).toBe(
    false,
  )
})
