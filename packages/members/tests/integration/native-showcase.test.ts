import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalLearningEventDeliveryLifecycle,
  LearningShowcaseSourceSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { LearningEventLifecycleFixture } from '../fakes/learning-event-lifecycle-fixture'
import { grantingLearnerStorageAuthority } from '../fakes/native-learning-in-memory'
import {
  buildApp,
  grantLifetime,
  LEARNING_TEST_KIDS_SESSION_ID,
  lessonBlockRevisionForTest,
  seedSampleCourse,
} from '../helpers'

test('Mural S2S exige ator original e usa o mesmo leitor nativo da rota de aluno', async () => {
  const token = 'token-privado-mural-da-prova',
    env = buildApp({ internalToken: token }),
    course = seedSampleCourse(env.courses, 'mural-nativo', 'published', 'kids'),
    lessonId = course.lessonIds[0],
    blockId = randomUUID(),
    accountId = randomUUID(),
    profileId = randomUUID(),
    project = createBlankProjectSnapshot(blockId, 'Trabalho do aluno')
  env.courses.blocks.push({
    id: blockId,
    lessonId,
    kind: 'studio',
    sortOrder: 10,
    content: {
      kind: 'studio',
      initialProject: project,
      showcase: { enabled: true, title: 'Projeto pronto', summary: 'Criação do aluno' },
    },
  })
  grantLifetime(env.entitlements, { userId: accountId, courseRef: course.slug })
  env.kidsJourneySnapshots.owners.set(profileId, accountId)
  const publicHeaders = {
      'content-type': 'application/json',
      'x-internal-token': token,
      'x-auth-user-id': profileId,
      'x-auth-account-id': accountId,
    },
    actor = {
      kind: 'learner_profile' as const,
      actor: { userId: accountId, profileId, sessionId: LEARNING_TEST_KIDS_SESSION_ID },
      sessionExpiresAt: new Date(env.clockRef.now.getTime() + 60_000).toISOString(),
    },
    body = { actor, lessonId, blockId },
    call = (input: unknown = body, headers: Record<string, string> = {}) =>
      env.app.handle(
        new Request('http://localhost/members/internal/showcase-eligibility', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': token, ...headers },
          body: JSON.stringify(input),
        }),
      )
  expect(LearningShowcaseSourceSchema.parse(await (await call()).json())).toMatchObject({
    request: body,
    payload: { eligible: false },
  })
  const written = await env.app.handle(
    new Request(
      `http://localhost/members/lessons/${lessonId}/blocks/${blockId}/studio-submission`,
      {
        method: 'POST',
        headers: publicHeaders,
        body: JSON.stringify({
          operationId: randomUUID(),
          revision: await lessonBlockRevisionForTest(env.app, blockId),
          project,
        }),
      },
    ),
  )
  expect({ status: written.status, body: await written.json() }).toMatchObject({ status: 200 })
  const result = await call()
  expect(result.status).toBe(200)
  expect(result.headers.get('cache-control')).toBe('private, no-store')
  expect(LearningShowcaseSourceSchema.parse(await result.json())).toMatchObject({
    request: body,
    learnerProfileCreatedAt: '2020-01-01T00:00:00.123456Z',
    payload: { eligible: true, title: 'Projeto pronto', summary: 'Criação do aluno' },
  })
  expect((await call(body, { authorization: 'Bearer não-aceito' })).status).toBe(401)
  expect((await call(body, { 'x-auth-user-id': profileId })).status).toBe(401)
  expect((await call({ ...body, privileged: true })).status).toBe(400)
  expect((await call({ userId: profileId, accountId, lessonId, blockId })).status).toBe(400)
  expect(
    (
      await env.app.handle(
        new Request(
          `http://localhost/members/internal/showcase-eligibility?userId=${profileId}&accountId=${accountId}&lessonId=${lessonId}&blockId=${blockId}`,
          { headers: { 'x-internal-token': token } },
        ),
      )
    ).status,
  ).toBe(404)
})

test('fonte factual atual não renova a janela Study nem troca a origem do perfil', async () => {
  for (const mode of ['expiry', 'creator', 'custody', 'archived', 'pending'] as const) {
    const now = new Date('2026-12-02T15:00:00Z'),
      clock = () => now,
      fixture = new LearningEventLifecycleFixture(clock),
      authority = grantingLearnerStorageAuthority(clock),
      token = 'token-protocolo-showcase',
      accountId = randomUUID(),
      profileId = randomUUID(),
      env = buildApp({
        now,
        internalToken: token,
        learnerStorageAuthority: {
          read: async (actor) => {
            const result = await authority.read(actor)
            fixture.observe({ kind: 'learner_profile', scope: result })
            return result
          },
        },
        learningEventLifecycle: {
          read: async (request) => {
            // Dublê de transporte rotulado: prova nova e válida não pode substituir a janela inicial.
            if (mode === 'expiry') now.setTime(now.getTime() + 2000)
            const result = await fixture.read(request),
              record = result.records[0]
            if (record?.kind !== 'learner_profile' || !record.profile)
              throw new Error('Fixture ausente.')
            const records = [
              {
                ...record,
                profile: {
                  ...record.profile,
                  ...(mode === 'creator' ? { creatorAccountSnapshotId: randomUUID() } : {}),
                  ...(mode === 'custody'
                    ? { custody: { kind: 'family_account' as const, familyId: randomUUID() } }
                    : {}),
                  ...(mode === 'archived' ? { status: 'archived' as const } : {}),
                  ...(mode === 'pending' ? { admissionState: 'pending' as const } : {}),
                },
              },
            ]
            return {
              ...result,
              records,
              snapshotHash: sha256Hex(
                canonicalLearningEventDeliveryLifecycle({ request, records }),
              ),
            }
          },
        },
      }),
      course = seedSampleCourse(env.courses, `source-${mode}`, 'published', 'kids'),
      lessonId = course.lessonIds[0],
      blockId = randomUUID()
    env.courses.blocks.push({
      id: blockId,
      lessonId,
      kind: 'studio',
      sortOrder: 10,
      content: { kind: 'studio', initialProject: createBlankProjectSnapshot(blockId, 'Trabalho') },
    })
    grantLifetime(env.entitlements, { userId: accountId, courseRef: course.slug })
    env.kidsJourneySnapshots.owners.set(profileId, accountId)
    const response = await env.app.handle(
      new Request('http://localhost/members/internal/showcase-eligibility', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-internal-token': token },
        body: JSON.stringify({
          actor: {
            kind: 'learner_profile',
            actor: {
              userId: accountId,
              profileId,
              sessionId: LEARNING_TEST_KIDS_SESSION_ID,
            },
            sessionExpiresAt: new Date(now.getTime() + 60000).toISOString(),
          },
          lessonId,
          blockId,
        }),
      }),
    )
    expect({ mode, status: response.status, body: await response.json() }).toMatchObject({
      mode,
      status: 503,
      body: { error: { code: 'LEARNING_IDENTITY_UNAVAILABLE' } },
    })
  }
})
