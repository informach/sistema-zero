import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { resolveLearningActor } from '../../src/interfaces/http/auth'

const A = randomUUID(),
  B = randomUUID(),
  P = A,
  SID = randomUUID(),
  expires = new Date(Date.now() + 3600_000).toISOString()
test('sujeito do Hub usa sessão real; perfil com UUID igual ao adulto mantém autor B distinto', () => {
  const headers = {
    'x-auth-user-id': P,
    'x-auth-account-id': B,
    'x-auth-kids-context': 'student',
    'x-auth-kids-session-id': SID,
    'x-auth-session-expires-at': expires,
  }
  expect(resolveLearningActor(headers)).toEqual({
    kind: 'learner_profile',
    actor: { userId: B, profileId: P, sessionId: SID },
    sessionExpiresAt: expires,
  })
  expect(
    resolveLearningActor({
      'x-auth-user-id': A,
      'x-auth-regular-session-id': SID,
      'x-auth-session-expires-at': expires,
    }),
  ).toEqual({ kind: 'adult_account', accountId: A, sessionId: SID, sessionExpiresAt: expires })
  for (const invalid of [
    { ...headers, 'x-auth-account-id': undefined },
    { ...headers, 'x-auth-kids-context': 'parent' },
    { ...headers, 'x-auth-session-expires-at': undefined },
    { ...headers, 'x-auth-kids-session-id': 'inventado' },
    { ...headers, 'x-auth-desktop-device-id': randomUUID() },
    { ...headers, 'x-auth-impersonator-id': randomUUID() },
  ])
    expect(resolveLearningActor(invalid)).toBeUndefined()
  expect(
    resolveLearningActor({ 'x-auth-user-id': A, 'x-auth-session-expires-at': expires }),
  ).toBeUndefined()
})
