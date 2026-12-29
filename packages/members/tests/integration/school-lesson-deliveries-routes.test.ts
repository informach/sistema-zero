import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { galleryDeliveryRoutes } from '../../src/interfaces/http/routes/gallery-delivery.routes'
import { schoolLessonDeliveriesRoutes } from '../../src/interfaces/http/routes/school-lesson-deliveries.routes'

/**
 * C2b: the private transport of the badge's Pinta delivery accepts only the member-shell, without
 * edge identity headers, and only the `school_student` actor. D3: the lesson gallery has its own
 * private transport (the works of the same lesson); the account's gallery route (free-tool
 * creations) still refuses the badge explicitly.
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

function server(withService = true, withGallery = true) {
  const calls: Array<{ op: string; target: unknown; input: unknown; extra?: unknown }> = []
  const app = new Elysia().onError({ as: 'global' }, onError).use(
    schoolLessonDeliveriesRoutes({
      internalToken: INTERNAL,
      ...(withService
        ? {
            service: {
              preparePinta: async (target: unknown, input: unknown) => {
                calls.push({ op: 'prepare', target, input })
                return { completed: true, result: { submittedAt: 'x' } } as never
              },
              commitPinta: async (target: unknown, input: unknown, source: unknown, options) => {
                calls.push({
                  op: 'commit',
                  target,
                  input,
                  extra: { source, copyGeneration: options.copyGeneration },
                })
                return { submittedAt: 'x' }
              },
              ...(withGallery
                ? {
                    prepareGallery: async (target: unknown, input: unknown) => {
                      calls.push({ op: 'gallery-prepare', target, input })
                      return { completed: true, result: { submittedAt: 'x' } } as never
                    },
                    commitGallery: async (
                      target: unknown,
                      input: unknown,
                      verified: unknown,
                      options: { copyGeneration: string },
                    ) => {
                      calls.push({
                        op: 'gallery-commit',
                        target,
                        input,
                        extra: { verified, copyGeneration: options.copyGeneration },
                      })
                      return { submittedAt: 'x' }
                    },
                  }
                : {}),
            },
          }
        : {}),
    }),
  )
  return { app, calls }
}
const actor = () => ({
  kind: 'school_student',
  school: {
    purpose: 'school_learning_scope_v1',
    profileId: randomUUID(),
    sessionId: randomUUID(),
    institutionId: randomUUID(),
  },
  sessionExpiresAt: '2026-12-05T13:10:00.000Z',
})
const lessonId = randomUUID(),
  blockId = randomUUID(),
  input = { requestId: randomUUID(), revision: 'a'.repeat(32), sourceRevision: 3 },
  path = (op: string) =>
    op.startsWith('gallery-')
      ? `http://members/members/internal/school-student/lesson-deliveries/gallery/${lessonId}/${blockId}/${op.slice('gallery-'.length)}`
      : `http://members/members/internal/school-student/lesson-deliveries/pinta/${lessonId}/${blockId}/${op}`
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

describe('C2b: a entrega do Pinta do crachá pelo transporte privado', () => {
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
    const refused: Record<string, string>[] = [
      { 'x-internal-token': 'outro-token-0123456789' },
      { 'x-consumer-id': 'institutions' },
      { 'x-auth-user-id': randomUUID() },
      { 'x-auth-kids-context': 'school' },
      { authorization: 'Bearer token' },
    ]
    for (const headers of refused)
      expect((await app.handle(post('prepare', body, headers))).status).toBe(401)
    expect(calls).toEqual([])
  })

  test('ator de conta ou de responsável, pedido torto ou campo a mais não passam pelo esquema', async () => {
    const { app, calls } = server()
    for (const body of [
      {
        actor: {
          kind: 'learner_profile',
          actor: { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() },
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

  test('sem o serviço montado, 424', async () => {
    const { app } = server(false)
    const response = await app.handle(post('prepare', { actor: actor(), input }))
    expect(response.status).toBe(424)
    expect(await response.json()).toMatchObject({
      error: { code: 'SCHOOL_LESSON_DELIVERIES_UNAVAILABLE' },
    })
  })

  test('a galeria recusa a sessão do crachá de forma explícita, antes de resolver qualquer ator', async () => {
    const asked: unknown[] = []
    const app = new Elysia().onError({ as: 'global' }, onError).use(
      galleryDeliveryRoutes({
        internalToken: INTERNAL,
        learnerSubject: () => {
          throw new Error('não deveria resolver o ator da conta')
        },
        gallery: {
          prepare: async (...args: unknown[]) => {
            asked.push(args)
            return { completed: true, result: { submittedAt: 'x' } }
          },
          commit: async () => ({ submittedAt: 'x' }),
        },
      }),
    )
    const response = await app.handle(
      new Request(`http://members/lessons/${lessonId}/blocks/${blockId}/gallery-prepare`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': INTERNAL,
          'x-auth-user-id': randomUUID(),
          'x-auth-kids-context': 'school',
          'x-auth-kids-session-id': randomUUID(),
        },
        body: JSON.stringify({
          requestId: randomUUID(),
          revision: 'a'.repeat(32),
          items: [{ itemId: 'desenho', revision: 1 }],
        }),
      }),
    )
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({
      error: { code: 'SCHOOL_GALLERY_DELIVERY_CLOSED' },
    })
    expect(asked).toEqual([])
  })
})

describe('D3: a galeria da aula do crachá pelo transporte privado', () => {
  const itemId = randomUUID()
  const galleryInput = {
    requestId: randomUUID(),
    revision: 'b'.repeat(32),
    items: [{ itemId, revision: 2 }],
  }
  const verified = [{ itemId, revision: 2, contentFingerprint: `v1:${'c'.repeat(64)}` }]

  test('preparar e confirmar chegam ao serviço com o alvo, o pedido e o que o BFF conferiu', async () => {
    const { app, calls } = server()
    const who = actor(),
      copyGeneration = randomUUID()
    for (const [op, extra] of [
      ['gallery-prepare', {}],
      ['gallery-commit', { copyGeneration, verified }],
    ] as const) {
      const response = await app.handle(post(op, { actor: who, input: galleryInput, ...extra }))
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    }
    const target = { actor: who, lessonId, blockId }
    expect(calls).toEqual([
      { op: 'gallery-prepare', target, input: galleryInput },
      { op: 'gallery-commit', target, input: galleryInput, extra: { verified, copyGeneration } },
    ])
  })

  test('a escolha que não é um bloco, o ator de conta, a confirmação sem o conferido ou com endereço não passam', async () => {
    const { app, calls } = server()
    for (const body of [
      {
        actor: actor(),
        input: { ...galleryInput, items: [{ itemId: 'meu-desenho', revision: 1 }] },
      },
      { actor: actor(), input: { ...galleryInput, items: [] } },
      {
        actor: {
          kind: 'learner_profile',
          actor: { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() },
          sessionExpiresAt: '2026-12-05T13:10:00.000Z',
        },
        input: galleryInput,
      },
      { actor: actor(), input: galleryInput, copies: [{ source: 'x', destination: 'y' }] },
    ])
      expect((await app.handle(post('gallery-prepare', body))).status).toBe(400)
    for (const body of [
      { actor: actor(), input: galleryInput, copyGeneration: randomUUID() },
      {
        actor: actor(),
        input: galleryInput,
        copyGeneration: randomUUID(),
        verified,
        source: { storageKey: 'creations/x/project.gz', url: 'https://u/x' },
      },
      {
        actor: actor(),
        input: galleryInput,
        copyGeneration: randomUUID(),
        verified: [{ itemId, revision: 2, contentFingerprint: 'outra' }],
      },
    ])
      expect((await app.handle(post('gallery-commit', body))).status).toBe(400)
    expect(calls).toEqual([])
  })

  test('as mesmas guardas da origem privada; sem a galeria montada, 424', async () => {
    const { app, calls } = server()
    const refused = await app.handle(
      post(
        'gallery-prepare',
        { actor: actor(), input: galleryInput },
        { 'x-auth-user-id': randomUUID() },
      ),
    )
    expect(refused.status).toBe(401)
    expect(calls).toEqual([])
    const without = server(true, false)
    const response = await without.app.handle(
      post('gallery-prepare', { actor: actor(), input: galleryInput }),
    )
    expect(response.status).toBe(424)
    expect(await response.json()).toMatchObject({
      error: { code: 'SCHOOL_LESSON_DELIVERIES_UNAVAILABLE' },
    })
  })
})
