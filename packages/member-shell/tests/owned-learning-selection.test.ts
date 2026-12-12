import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  learningDeliveryActor,
  sameLearningDeliveryScope,
} from '../src/lib/learning-delivery-actor'
import type { SessionUser } from '../src/lib/types'
import {
  readLearningCourseDeliveryRequest,
  readLearningCourseDeliverySession,
} from '../src/server/learning-course-delivery-session'
import {
  readLearningDeliveryRequest,
  readLearningDeliverySession,
} from '../src/server/learning-delivery-session'

const account = {
  id: randomUUID(),
  email: '',
  firstName: 'Titular',
  lastName: '',
  role: 'customer',
  status: 'active',
  app: 'familia',
  regularSessionId: randomUUID(),
  sessionExpiresAt: new Date(Date.now() + 60_000).toISOString(),
} satisfies SessionUser
const profileId = randomUUID()

test('renovação preserva o escopo; trocar perfil, conta, SID ou namespace não preserva', () => {
  const actor = learningDeliveryActor(account, profileId)
  if (actor?.kind !== 'owned_learner_profile') throw new Error('Ator declarado inválido.')
  expect(
    sameLearningDeliveryScope(actor, {
      ...actor,
      sessionExpiresAt: new Date(Date.now() + 120_000).toISOString(),
    }),
  ).toBe(true)
  for (const other of [
    { ...actor, profileId: randomUUID() },
    { ...actor, accountId: randomUUID() },
    { ...actor, sessionId: randomUUID() },
    {
      kind: 'adult_account' as const,
      accountId: actor.profileId,
      sessionId: actor.sessionId,
      sessionExpiresAt: actor.sessionExpiresAt,
    },
  ])
    expect(sameLearningDeliveryScope(actor, other)).toBe(false)
})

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
  expect('kids' in account).toBe(false)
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

test.each([
  readLearningDeliveryRequest,
  readLearningCourseDeliveryRequest,
])('requisição selecionada conserva perfil e exige a sessão documental para escrever: %p', async (read) => {
  const session = {
      getSession: async () => account,
      verifyAccessToken: async () => ({ ok: false as const, expired: true }),
    },
    gateway = { refreshSession: async () => ({ state: 'invalid' as const }) },
    request = (sid: string | null, method = 'POST', selected: string = profileId) =>
      new Request('https://familia.test/api/test', {
        method,
        headers: { 'x-learning-profile-id': selected, ...(sid ? { 'x-sz-session': sid } : {}) },
      })
  expect(await read(session, gateway, request(account.regularSessionId ?? null))).toMatchObject({
    state: 'resolved',
    actor: { kind: 'owned_learner_profile', profileId, accountId: account.id },
  })
  for (const sid of [null, randomUUID()])
    expect(await read(session, gateway, request(sid))).toMatchObject({
      state: 'denied',
      status: 409,
      code: 'SESSION_CHANGED',
    })
  expect(await read(session, gateway, request(null, 'GET'))).toMatchObject({
    state: 'resolved',
    actor: { profileId },
  })
  expect(
    await read(session, gateway, request(account.regularSessionId ?? null, 'POST', 'invalid')),
  ).toMatchObject({ state: 'denied', status: 400 })
})
