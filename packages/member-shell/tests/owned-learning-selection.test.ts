import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { learningDeliveryActor } from '../src/lib/learning-delivery-actor'
import type { SessionUser } from '../src/lib/types'
import { readLearningCourseDeliverySession } from '../src/server/learning-course-delivery-session'
import { readLearningDeliverySession } from '../src/server/learning-delivery-session'

const account: SessionUser = {
  id: randomUUID(),
  email: '',
  firstName: 'Titular',
  lastName: '',
  role: 'customer',
  status: 'active',
  app: 'familia',
  regularSessionId: randomUUID(),
  sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
}
const profileId = randomUUID()

test('seleção pede a identidade própria do perfil sem alterar a conta ou criar sessão Kids', () => {
  expect(learningDeliveryActor(account, profileId)).toEqual({
    kind: 'owned_learner_profile',
    accountId: account.id,
    profileId,
    sessionId: account.regularSessionId,
    sessionExpiresAt: account.sessionExpiresAt,
  })
  expect(learningDeliveryActor(account)?.kind).toBe('adult_account')
  expect(learningDeliveryActor(account, 'invalid')).toBeNull()
  expect(account.kids).toBeUndefined()
  expect(account.id).not.toBe(profileId)
})

test.each([
  readLearningDeliverySession,
  readLearningCourseDeliverySession,
])('seleção acompanha refresh da mesma sessão e recusa troca da sessão da mesma conta: %p', async (read) => {
  const old = { ...account, sessionExpiresAt: new Date(Date.now() - 1000).toISOString() }
  const session = {
    getSession: async () => old,
    verifyAccessToken: async () => ({ ok: true as const, user: account }),
  }
  const gateway = {
    refreshSession: async () => ({ state: 'renewed' as const, accessToken: 'verified-fixture' }),
  }
  const resolved = await read(session, gateway, profileId)
  expect(resolved).toMatchObject({
    state: 'resolved',
    user: { id: account.id },
    actor: {
      kind: 'owned_learner_profile',
      accountId: account.id,
      profileId,
      sessionId: account.regularSessionId,
    },
  })
  expect(
    await read(
      {
        ...session,
        verifyAccessToken: async () => ({
          ok: true,
          user: { ...account, regularSessionId: randomUUID() },
        }),
      },
      gateway,
      profileId,
    ),
  ).toMatchObject({ state: 'denied', status: 409, code: 'VIEWER_CHANGED' })
})

test('a intenção não promove perfil de criança ou suporte a titular', () => {
  expect(
    learningDeliveryActor(
      {
        ...account,
        id: randomUUID(),
        activeProfile: { accountId: account.id },
        kids: {
          kind: 'student',
          sessionId: randomUUID(),
          deviceId: randomUUID(),
          grantId: randomUUID(),
        },
      },
      profileId,
    ),
  ).toBeNull()
  expect(
    learningDeliveryActor({ ...account, activeProfile: { accountId: randomUUID() } }, profileId),
  ).toBeNull()
  expect(
    learningDeliveryActor({ ...account, act: { sub: randomUUID(), mode: 'write' } }, profileId),
  ).toBeNull()
})
