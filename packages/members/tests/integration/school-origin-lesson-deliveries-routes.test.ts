import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import {
  SchoolOriginCreationSourceRequiredError,
  SchoolOriginProfileNotAdmittedError,
} from '../../src/domain/creations/creation.errors'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { schoolOriginLessonDeliveriesRoutes } from '../../src/interfaces/http/routes/school-origin-lesson-deliveries.routes'

/**
 * Revisão do C3b: o transporte privado da entrega do desenho do Pinta em casa do perfil assumido da
 * escola. Só o member-shell, sem cabeçalho de identidade da borda, e só o ator `learner_profile`. As
 * recusas tipadas do serviço (perfil da família, sem admissão) voltam com o status e o código.
 */
const INTERNAL = 'internal-token-0123456789'
const logger = createLogger({ level: 'error' })
const onError = ({
  code,
  error,
  set,
}: {
  code: unknown
  error: unknown
  set: { status?: unknown }
}) => {
  const { status, body } = buildErrorResponse({
    code: code as never,
    error: error as never,
    logger,
  })
  set.status = status
  return body
}

function server(options: { withService?: boolean; fail?: Error } = {}) {
  const calls: Array<{ op: string; target: unknown; input: unknown; extra?: unknown }> = []
  const app = new Elysia().onError({ as: 'global' }, onError).use(
    schoolOriginLessonDeliveriesRoutes({
      internalToken: INTERNAL,
      ...(options.withService === false
        ? {}
        : {
            service: {
              preparePinta: async (target: unknown, input: unknown) => {
                calls.push({ op: 'prepare', target, input })
                if (options.fail) throw options.fail
                return { completed: true, result: { submittedAt: 'x' } } as never
              },
              commitPinta: async (target: unknown, input: unknown, source: unknown, extra) => {
                calls.push({
                  op: 'commit',
                  target,
                  input,
                  extra: { source, copyGeneration: extra.copyGeneration },
                })
                return { submittedAt: 'x' }
              },
              prepareGallery: async (target: unknown, input: unknown) => {
                calls.push({ op: 'gallery-prepare', target, input })
                if (options.fail) throw options.fail
                return { completed: true, result: { submittedAt: 'x' } } as never
              },
              commitGallery: async (
                target: unknown,
                input: unknown,
                verified: unknown,
                extra: { copyGeneration: string },
              ) => {
                calls.push({
                  op: 'gallery-commit',
                  target,
                  input,
                  extra: { verified, copyGeneration: extra.copyGeneration },
                })
                return { submittedAt: 'x' }
              },
            },
          }),
    }),
  )
  return { app, calls }
}
const actor = () => ({
  kind: 'learner_profile',
  actor: { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() },
  sessionExpiresAt: '2026-12-05T13:10:00.000Z',
})
const lessonId = randomUUID(),
  blockId = randomUUID(),
  input = { requestId: randomUUID(), revision: 'a'.repeat(32), sourceRevision: 3 },
  path = (op: string) =>
    op.startsWith('gallery-')
      ? `http://members/members/internal/school-origin/lesson-deliveries/gallery/${lessonId}/${blockId}/${op.slice('gallery-'.length)}`
      : `http://members/members/internal/school-origin/lesson-deliveries/pinta/${lessonId}/${blockId}/${op}`
function post(op: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(path(op), {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-internal-token': INTERNAL,
      'x-consumer-id': 'member-shell',
      ...headers,
    },
    body: JSON.stringify(body),
  })
}

describe('revisão do C3b: a entrega do Pinta em casa do perfil da escola pelo transporte privado', () => {
  test('preparar e confirmar chegam ao serviço com o alvo e só o seu dado', async () => {
    const { app, calls } = server()
    const who = actor(),
      copyGeneration = randomUUID(),
      source = { storageKey: 'creations/x/lesson-submissions/y/document.gz', url: 'https://u/x' }
    for (const [op, extra] of [
      ['prepare', {}],
      ['commit', { copyGeneration, source }],
    ] as const) {
      const response = await app.handle(post(op, { actor: who, input, ...extra }))
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    }
    const target = { actor: who, lessonId, blockId }
    expect(calls).toEqual([
      { op: 'prepare', target, input },
      { op: 'commit', target, input, extra: { source, copyGeneration } },
    ])
  })

  test('sem token interno, outro consumidor ou com identidade da borda: recusa antes do serviço', async () => {
    const { app, calls } = server()
    const body = { actor: actor(), input }
    for (const headers of [
      { 'x-internal-token': 'outro-token-0123456789' },
      { 'x-consumer-id': 'institutions' },
      { 'x-auth-user-id': randomUUID() },
      { 'x-auth-kids-context': 'student' },
      { authorization: 'Bearer token' },
    ] as Record<string, string>[])
      expect((await app.handle(post('prepare', body, headers))).status).toBe(401)
    expect(calls).toEqual([])
  })

  test('crachá, conta, pedido torto ou campo a mais não passam pelo esquema', async () => {
    const { app, calls } = server()
    for (const body of [
      {
        actor: {
          kind: 'school_student',
          school: {
            purpose: 'school_learning_scope_v1',
            profileId: randomUUID(),
            sessionId: randomUUID(),
            institutionId: randomUUID(),
          },
          sessionExpiresAt: '2026-12-05T13:10:00.000Z',
        },
        input,
      },
      {
        actor: {
          kind: 'adult_account',
          accountId: randomUUID(),
          sessionId: randomUUID(),
          sessionExpiresAt: '2026-12-05T13:10:00.000Z',
        },
        input,
      },
      { actor: actor(), input: { ...input, sourceRevision: 0 } },
      { actor: actor(), input, storageKey: 'creations/outro/document.gz' },
    ])
      expect((await app.handle(post('prepare', body))).status).toBe(400)
    expect(
      (await app.handle(post('commit', { actor: actor(), input, copyGeneration: randomUUID() })))
        .status,
    ).toBe(400)
    expect(calls).toEqual([])
  })

  test('as recusas tipadas do serviço voltam com o status e o código; sem o serviço, 424', async () => {
    for (const [error, status, code] of [
      [new SchoolOriginCreationSourceRequiredError(), 409, 'CREATION_PROFILE_NOT_SCHOOL_ORIGIN'],
      [new SchoolOriginProfileNotAdmittedError(), 409, 'CREATION_PROFILE_NOT_ADMITTED'],
    ] as const) {
      const { app } = server({ fail: error })
      const response = await app.handle(post('prepare', { actor: actor(), input }))
      expect(response.status).toBe(status)
      expect(await response.json()).toMatchObject({ error: { code } })
    }
    const { app } = server({ withService: false })
    const response = await app.handle(post('prepare', { actor: actor(), input }))
    expect(response.status).toBe(424)
    expect(await response.json()).toMatchObject({
      error: { code: 'SCHOOL_ORIGIN_LESSON_DELIVERIES_UNAVAILABLE' },
    })
  })
})

describe('D3: a galeria da aula em casa do perfil da escola pelo transporte privado', () => {
  const itemId = randomUUID()
  const galleryInput = {
    requestId: randomUUID(),
    revision: 'b'.repeat(32),
    items: [{ itemId, revision: 4 }],
  }
  const verified = [{ itemId, revision: 4, contentFingerprint: `v2:${'d'.repeat(64)}` }]

  test('preparar e confirmar chegam ao serviço; só a sessão do perfil', async () => {
    const { app, calls } = server()
    const who = actor(),
      copyGeneration = randomUUID()
    expect(
      (await app.handle(post('gallery-prepare', { actor: who, input: galleryInput }))).status,
    ).toBe(200)
    expect(
      (
        await app.handle(
          post('gallery-commit', { actor: who, input: galleryInput, copyGeneration, verified }),
        )
      ).status,
    ).toBe(200)
    const target = { actor: who, lessonId, blockId }
    expect(calls).toEqual([
      { op: 'gallery-prepare', target, input: galleryInput },
      { op: 'gallery-commit', target, input: galleryInput, extra: { verified, copyGeneration } },
    ])
    const badge = {
      kind: 'school_student',
      school: {
        purpose: 'school_learning_scope_v1',
        profileId: randomUUID(),
        sessionId: randomUUID(),
        institutionId: randomUUID(),
      },
      sessionExpiresAt: '2026-12-05T13:10:00.000Z',
    }
    const refused = server()
    expect(
      (await refused.app.handle(post('gallery-prepare', { actor: badge, input: galleryInput })))
        .status,
    ).toBe(400)
    expect(refused.calls).toEqual([])
  })

  test('as recusas tipadas do serviço (perfil da família, sem admissão) voltam com o código', async () => {
    for (const [fail, status, code] of [
      [new SchoolOriginCreationSourceRequiredError(), 409, 'CREATION_PROFILE_NOT_SCHOOL_ORIGIN'],
      [new SchoolOriginProfileNotAdmittedError(), 409, 'CREATION_PROFILE_NOT_ADMITTED'],
    ] as const) {
      const { app } = server({ fail })
      const response = await app.handle(
        post('gallery-prepare', { actor: actor(), input: galleryInput }),
      )
      expect(response.status).toBe(status)
      expect(await response.json()).toMatchObject({ error: { code } })
    }
  })
})
