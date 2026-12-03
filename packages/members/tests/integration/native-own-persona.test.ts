import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { AccessDeniedError } from '../../src/domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../src/domain/learning/learning-identity.errors'
import { buildApp } from '../helpers'
import { currentLearningActorFixture } from '../support/learning-creation-context-fixture'

const subject = randomUUID(),
  creator = randomUUID(),
  authorizer = randomUUID(),
  familyId = randomUUID()
const studyHeaders = {
  'x-auth-user-id': subject,
  'x-auth-account-id': authorizer,
  'x-auth-kids-context': 'student',
  'x-auth-kids-session-id': randomUUID(),
  [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 3600000).toISOString(),
  'content-type': 'application/json',
}

test('Study recusa namespace adulto nas dez operações próprias sem alcançar a fonte ou stores', async () => {
  let calls = 0
  const { app } = buildApp({
    personaAuthority: {
      resolve: async () => {
        calls++
        throw new Error('Não deve alcançar a fonte.')
      },
    },
  })
  for (const [method, path, body] of [
    ['GET', '/avatar', undefined],
    ['PUT', '/avatar', { slots: {} }],
    ['PUT', '/avatar/photo', { photoUrl: 'https://fixture.invalid/x.png' }],
    ['POST', '/avatar/parts/corpo/buy', undefined],
    ['GET', '/room', undefined],
    ['PUT', '/room', { theme: 'aconchego', placedItems: [], pet: null }],
    ['POST', '/room/items/mesa/buy', undefined],
    ['GET', '/house', undefined],
    ['PUT', '/house', { house: {}, revision: 0 }],
    ['POST', '/house/buy', { pieceId: 'x' }],
  ] as const) {
    const response = await app.handle(
      new Request(`http://localhost/members${path}?audience=adult`, {
        method,
        headers: studyHeaders,
        ...(body ? { body: JSON.stringify(body) } : {}),
      }),
    )
    expect({ method, path, status: response.status }).toEqual({ method, path, status: 403 })
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(calls).toBe(0)
})

test('fonte atual decide recusa/indisponibilidade; ausência de prova, suporte ou parent não vira persona adulta', async () => {
  for (const [error, status] of [
    [new AccessDeniedError(), 403],
    [new LearningIdentityUnavailableError(), 503],
  ] as const) {
    const { app } = buildApp({
      personaAuthority: {
        resolve: async () => {
          throw error
        },
      },
    })
    for (const path of ['avatar', 'room', 'house'])
      expect(
        (
          await app.handle(
            new Request(`http://localhost/members/${path}`, { headers: studyHeaders }),
          )
        ).status,
      ).toBe(status)
  }
  const { app } = buildApp()
  for (const context of ['parent', 'desktop'])
    expect(
      (
        await app.handle(
          new Request('http://localhost/members/avatar', {
            headers: { ...studyHeaders, 'x-auth-kids-context': context },
          }),
        )
      ).status,
    ).toBe(403)
  expect(
    (
      await app.handle(
        new Request('http://localhost/members/avatar', {
          headers: { ...studyHeaders, 'x-auth-impersonator-id': randomUUID() },
        }),
      )
    ).status,
  ).toBe(403)
  // O wrapper de fixtures só completa header ausente; vazio explícito simula falta real.
  expect(
    (
      await app.handle(
        new Request('http://localhost/members/avatar', {
          headers: { ...studyHeaders, 'x-auth-kids-session-id': '' },
        }),
      )
    ).status,
  ).toBe(403)
})

test('conta regular na vitrine Kids permanece adulta, sem herdar foto/inventário da criança UUID igual', async () => {
  const { app, avatar } = buildApp()
  await avatar.setPhotoUrl(
    subject,
    creator,
    'kids',
    'https://fixture.invalid/crianca.png',
    new Date(),
  )
  const headers = {
    'x-auth-user-id': subject,
    [SESSION_EXPIRATION_HEADER]: studyHeaders[SESSION_EXPIRATION_HEADER],
  }
  const response = await app.handle(
    new Request('http://localhost/members/avatar?audience=kids', { headers }),
  )
  expect(response.status).toBe(200)
  expect(await response.json()).toMatchObject({ photoUrl: null, owned: [], balance: 0 })
})

test('origem A é factual, B apenas autoriza; a projeção não expõe fonte ou SID', async () => {
  const now = new Date()
  const { app, avatar } = buildApp({
    now,
    personaAuthority: {
      resolve: async (actor) =>
        currentLearningActorFixture({
          kind: 'learner_profile',
          profileId: subject,
          creatorAccountSnapshotId: creator,
          authorizerAccountId: authorizer,
          familyId,
          financialOriginAccountId: null,
          clock: () => now,
          authCreatedAtUTC6: '2026-01-01T00:00:00.000001Z',
          deliveryActor: actor,
        }),
    },
  })
  const response = await app.handle(
    new Request('http://localhost/members/avatar/photo', {
      method: 'PUT',
      headers: studyHeaders,
      body: JSON.stringify({ photoUrl: 'https://fixture.invalid/foto.png' }),
    }),
  )
  expect(response.status).toBe(200)
  expect(avatar.accountIds.get(`${subject}:kids`)).toBe(creator)
  const output = JSON.stringify(
    await (
      await app.handle(new Request('http://localhost/members/avatar', { headers: studyHeaders }))
    ).json(),
  )
  for (const privateValue of [
    creator,
    authorizer,
    studyHeaders['x-auth-kids-session-id'],
    'creatorAccountSnapshotId',
    'generationCreatedAt',
    'frames',
  ])
    expect(output).not.toContain(privateValue)
})
