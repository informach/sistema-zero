import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { Elysia } from 'elysia'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { schoolOriginLessonCreationsRoutes } from '../../src/interfaces/http/routes/school-origin-lesson-creations.routes'

/**
 * C3b: the private transport of the lesson drafts at home (the profile the family took from the
 * school) accepts only the member-shell, without edge identity headers, and only the profile actor.
 */
const INTERNAL = 'internal-token-0123456789'
const logger = createLogger({ level: 'error' })

function server(withService = true) {
  const calls: Array<{ op: string; target: unknown; input?: unknown }> = []
  const record =
    (op: string) =>
    async (target: unknown, input?: unknown): Promise<never> => {
      calls.push({ op, target, input })
      return { ok: op } as never
    }
  const app = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const { status, body } = buildErrorResponse({ code, error, logger })
      set.status = status
      return body
    })
    .use(
      schoolOriginLessonCreationsRoutes({
        internalToken: INTERNAL,
        ...(withService
          ? {
              service: {
                read: record('read'),
                download: record('download'),
                reserve: record('reserve'),
                intent: record('intent'),
                confirm: record('confirm'),
                remove: record('remove'),
              },
            }
          : {}),
      }),
    )
  return { app, calls }
}
const actor = () => ({
  kind: 'learner_profile',
  actor: { userId: randomUUID(), profileId: randomUUID(), sessionId: randomUUID() },
  sessionExpiresAt: '2026-12-05T13:10:00.000Z',
})
const blockId = randomUUID(),
  lessonId = randomUUID(),
  path = (op: string, tool = 'lesson-pinta') =>
    `http://members/members/internal/school-origin/lesson-creations/${tool}/${blockId}/${op}`
function post(
  op: string,
  body: unknown,
  headers: Record<string, string> = {},
  tool = 'lesson-pinta',
) {
  return new Request(path(op, tool), {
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

describe('C3b: rotas privadas dos rascunhos da aula em casa do perfil da escola', () => {
  test('cada operação chega ao serviço com o alvo e só o seu dado', async () => {
    const { app, calls } = server()
    const who = actor(),
      operationId = randomUUID()
    const bodies: Array<[string, Record<string, unknown>]> = [
      ['read', {}],
      ['download', {}],
      ['reserve', { request: { any: 1 } }],
      ['intent', { operationId }],
      ['confirm', { proof: { any: 2 } }],
      ['remove', { baseRevision: 2, maxFormatVersion: 8 }],
    ]
    for (const [op, extra] of bodies) {
      const response = await app.handle(post(op, { actor: who, lessonId, ...extra }))
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    }
    const target = { actor: who, lessonId, tool: 'lesson-pinta', blockId }
    expect(calls).toEqual([
      { op: 'read', target, input: undefined },
      { op: 'download', target, input: undefined },
      { op: 'reserve', target, input: { any: 1 } },
      { op: 'intent', target, input: operationId },
      { op: 'confirm', target, input: { any: 2 } },
      { op: 'remove', target, input: { baseRevision: 2, maxFormatVersion: 8 } },
    ])
  })

  test('sem token interno, outro consumidor ou com identidade da borda: recusa antes do serviço', async () => {
    const { app, calls } = server()
    const body = { actor: actor(), lessonId }
    const refused = [
      post('read', body, { 'x-internal-token': 'outro-token-0123456789' }),
      post('read', body, { 'x-consumer-id': 'institutions' }),
      post('read', body, { 'x-auth-user-id': randomUUID() }),
      post('read', body, { 'x-auth-kids-context': 'school' }),
      post('read', body, { authorization: 'Bearer token' }),
    ]
    for (const request of refused) {
      const response = await app.handle(request)
      expect(response.status).toBe(401)
    }
    expect(calls).toEqual([])
  })

  test('crachá, conta, responsável ou forma torta não passam pelo esquema', async () => {
    const { app, calls } = server()
    const invalid: Array<[string, unknown, string?]> = [
      [
        'read',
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
          lessonId,
        },
      ],
      [
        'read',
        {
          actor: {
            kind: 'own_parent',
            accountId: randomUUID(),
            sessionId: randomUUID(),
            sessionExpiresAt: '2026-12-05T13:10:00.000Z',
          },
          lessonId,
        },
      ],
      [
        'read',
        {
          actor: {
            kind: 'adult_account',
            accountId: randomUUID(),
            sessionId: randomUUID(),
            sessionExpiresAt: '2026-12-05T13:10:00.000Z',
          },
          lessonId,
        },
      ],
      ['read', { actor: actor() }],
      ['read', { actor: actor(), lessonId, extra: true }],
      ['read', { actor: actor(), lessonId }, 'studio'],
      ['remove', { actor: actor(), lessonId, baseRevision: -1, maxFormatVersion: 8 }],
      ['intent', { actor: actor(), lessonId, operationId: 'nao-e-uuid' }],
    ]
    for (const [op, body, tool] of invalid) {
      const response = await app.handle(post(op, body, {}, tool))
      expect(response.status === 400 || response.status === 422).toBe(true)
    }
    expect(calls).toEqual([])
  })

  test('sem o serviço montado, 424 sem efeito', async () => {
    const { app } = server(false)
    const response = await app.handle(post('read', { actor: actor(), lessonId }))
    expect(response.status).toBe(424)
    expect(await response.json()).toEqual({
      error: {
        code: 'SCHOOL_ORIGIN_LESSON_CREATIONS_UNAVAILABLE',
        message: 'Os trabalhos da aula deste perfil não estão disponíveis agora.',
      },
    })
  })
})
