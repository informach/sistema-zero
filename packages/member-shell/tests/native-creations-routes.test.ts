import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { creationStorageKey } from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

/**
 * Virada, lote V5: o BFF dos transportes canônicos de todo sujeito (os rascunhos da aula e as
 * ferramentas livres), escuro antes da V7. A sessão de agora (o perfil do Kids de qualquer origem ou
 * a conta adulta) com a prova da página; o Members recebe só as claims conferidas e, nos rascunhos,
 * o `subjectId`; as recusas da fonte voltam com o código (a pausa com o `retry-after`).
 */
mock.module('server-only', () => ({}))
const { createNativeCreationRoutes } = await import('../src/routes/native-creations')

const PROFILE = '22222222-2222-4222-8222-222222222222'
const ACCOUNT = '44444444-4444-4444-8444-444444444444'
const SESSION = '33333333-3333-4333-8333-333333333333'
const REGULAR = '66666666-6666-4666-8666-666666666666'
const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const BIRTH = '2026-12-05T12:00:00.123456Z'
const NOW = Date.parse('2026-12-05T13:00:00.000Z')
const EXPIRES = '2099-01-01T00:00:00.000Z'
const kid = {
  id: PROFILE,
  email: '',
  firstName: 'Ana',
  lastName: '',
  role: 'student',
  status: 'active',
  sessionExpiresAt: EXPIRES,
  kids: { kind: 'student', sessionId: SESSION, deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: ACCOUNT, name: 'Ana' },
} as unknown as SessionUser
const adult = {
  id: ACCOUNT,
  email: 'adulto@example.test',
  firstName: 'Bia',
  lastName: '',
  role: 'customer',
  status: 'active',
  sessionExpiresAt: EXPIRES,
  regularSessionId: REGULAR,
} as unknown as SessionUser

function harness(user: SessionUser) {
  const calls: Array<{ path: string; body: Record<string, unknown> }> = [],
    gets: string[] = []
  let reply: (path: string) => { status: number; body: unknown; retryAfter?: string } = () => ({
    status: 200,
    body: {},
  })
  const routes = createNativeCreationRoutes({
    session: {
      getSession: async () => user,
      verifyAccessToken: async () => ({ ok: false, unavailable: false }) as never,
    },
    refresh: { refreshSession: async () => ({ state: 'expired' }) as never },
    gateway: {
      // A mesma assinatura do módulo do gateway (`opts` opcional, `T` com padrão).
      gatewayFetchHmac: async <T = unknown>(path: string, opts: CallOpts = {}) => {
        calls.push({ path, body: opts.body as Record<string, unknown> })
        return reply(path) as GatewayResponse<T>
      },
    },
    storage: {
      open: async () => null,
      create: async () => true,
      presignPut: async (input) => `https://r2.test/put/${input.key}`,
      presignGet: async (objectKey) => {
        gets.push(objectKey)
        return `https://r2.test/get/${objectKey}`
      },
    },
    clock: () => NOW,
  })
  return {
    routes,
    calls,
    gets,
    answer: (fn: typeof reply) => {
      reply = fn
    },
  }
}
const lessonCtx = {
  params: Promise.resolve({ lessonId: LESSON, tool: 'lesson-molda', blockId: BLOCK }),
}
const request = (
  path: string,
  headers: { session: string; viewer: string },
  init: RequestInit = {},
) =>
  new Request(`http://app.test/api/criacoes/${path}`, {
    ...init,
    headers: { 'x-sz-session': headers.session, 'x-sz-viewer': headers.viewer },
  })
const kidHeaders = { session: SESSION, viewer: PROFILE },
  adultHeaders = { session: REGULAR, viewer: ACCOUNT }

describe('virada, lote V5: o BFF dos rascunhos da aula de todo sujeito', () => {
  test('o perfil da família e o adulto: só as claims conferidas e o `subjectId` da sessão', async () => {
    for (const [user, headers, subjectId, kind] of [
      [kid, kidHeaders, PROFILE, 'learner_profile'],
      [adult, adultHeaders, ACCOUNT, 'adult_account'],
    ] as const) {
      const h = harness(user)
      h.answer(() => ({ status: 200, body: { item: null } }))
      const response = await h.routes.canonicalLessonDraft.GET(
        request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, headers),
        lessonCtx,
      )
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({ item: null })
      expect(h.calls).toHaveLength(1)
      expect(h.calls[0]?.path).toBe(`/members/internal/lesson-creations/lesson-molda/${BLOCK}/read`)
      expect(h.calls[0]?.body).toMatchObject({ lessonId: LESSON, subjectId, actor: { kind } })
    }
  })

  test('outra página ou outro sujeito na fila: nada sai', async () => {
    const h = harness(adult)
    const changed = await h.routes.canonicalLessonDraft.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, {
        ...adultHeaders,
        session: SESSION,
      }),
      lessonCtx,
    )
    expect(changed.status).toBe(409)
    expect(await changed.json()).toMatchObject({ error: { code: 'SESSION_CHANGED' } })
    const viewer = await h.routes.canonicalLessonDraft.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, {
        ...adultHeaders,
        viewer: PROFILE,
      }),
      lessonCtx,
    )
    expect(viewer.status).toBe(409)
    expect(await viewer.json()).toMatchObject({ error: { code: 'VIEWER_CHANGED' } })
    expect(h.calls).toEqual([])
  })

  test('as recusas da fonte voltam com o código; a pausa leva o retry-after', async () => {
    const h = harness(kid)
    h.answer(() => ({ status: 409, body: { error: { code: 'CREATION_REOPEN_REQUIRED' } } }))
    const reopen = await h.routes.canonicalLessonDraft.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, kidHeaders),
      lessonCtx,
    )
    expect(reopen.status).toBe(409)
    expect(await reopen.json()).toMatchObject({ error: { code: 'CREATION_REOPEN_REQUIRED' } })
    expect(reopen.headers.get('retry-after')).toBeNull()
    h.answer(() => ({
      status: 503,
      body: { error: { code: 'CREATION_SOURCE_MIGRATING' } },
      retryAfter: '45',
    }))
    const paused = await h.routes.canonicalLessonDraft.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`, kidHeaders),
      lessonCtx,
    )
    expect(paused.status).toBe(503)
    expect(paused.headers.get('retry-after')).toBe('45')
  })

  test('baixar do adulto: só o endereço adulto derivado da fonte é assinado', async () => {
    const identity = { kind: 'adult_account' as const, accountId: ACCOUNT }
    const key = canonicalLessonCreationObjectKey(
      identity,
      BIRTH,
      creationStorageKey(ACCOUNT, 'lesson-molda', BLOCK, 1, 'adult'),
    )
    const download = (storageRef: string) => ({
      status: 200,
      body: {
        item: { itemId: BLOCK, revision: 1 },
        storageRef,
        parts: [],
        source: { identity, generationCreatedAt: BIRTH },
      },
    })
    const h = harness(adult)
    h.answer(() => download(key))
    const signed = await h.routes.canonicalLessonDraftDownload.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}/baixar`, adultHeaders),
      lessonCtx,
    )
    expect(signed.status).toBe(200)
    expect(h.gets).toEqual([key])
    // Um endereço que não é o derivado da revisão guardada nunca é assinado.
    h.answer(() =>
      download(
        canonicalLessonCreationObjectKey(
          identity,
          BIRTH,
          creationStorageKey(ACCOUNT, 'lesson-molda', BLOCK, 2, 'adult'),
        ),
      ),
    )
    const refused = await h.routes.canonicalLessonDraftDownload.GET(
      request(`aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}/baixar`, adultHeaders),
      lessonCtx,
    )
    expect(refused.status).toBe(409)
    expect(h.gets).toEqual([key])
  })
})

describe('virada, lote V5: o BFF das ferramentas livres canônicas', () => {
  const listCtx = { params: Promise.resolve({ tool: 'molda' }) }
  test('o perfil vai ao caminho do perfil com o catálogo dele; o adulto, ao dele', async () => {
    for (const [user, headers, namespace, catalogAudience] of [
      [kid, kidHeaders, 'learner', 'kids'],
      [adult, adultHeaders, 'adult', 'adult'],
    ] as const) {
      const h = harness(user)
      h.answer(() => ({ status: 409, body: { error: { code: 'CREATION_REOPEN_REQUIRED' } } }))
      const response = await h.routes.nativeFreeList.GET(request('livres/molda', headers), listCtx)
      expect(response.status).toBe(409)
      expect(await response.json()).toMatchObject({ error: { code: 'CREATION_REOPEN_REQUIRED' } })
      expect(h.calls[0]?.path).toBe(`/members/internal/free-creations/${namespace}/list`)
      expect(h.calls[0]?.body).toMatchObject({ input: { tool: 'molda', catalogAudience } })
    }
  })

  test('a pausa leva o retry-after; a página trocada não chama o Members', async () => {
    const h = harness(kid)
    h.answer(() => ({
      status: 503,
      body: { error: { code: 'CREATION_SOURCE_MIGRATING' } },
      retryAfter: '30',
    }))
    const paused = await h.routes.nativeFreeList.GET(request('livres/molda', kidHeaders), listCtx)
    expect(paused.status).toBe(503)
    expect(await paused.json()).toMatchObject({ error: { code: 'CREATION_SOURCE_MIGRATING' } })
    expect(paused.headers.get('retry-after')).toBe('30')
    const before = h.calls.length
    const changed = await h.routes.nativeFreeRemove.DELETE(
      request(
        'livres/molda/obra',
        { ...kidHeaders, viewer: ACCOUNT },
        {
          method: 'DELETE',
          body: JSON.stringify({ baseRevision: 1, maxFormatVersion: 1 }),
        },
      ),
      { params: Promise.resolve({ tool: 'molda', itemId: 'obra' }) },
    )
    expect(changed.status).toBe(409)
    expect(h.calls).toHaveLength(before)
  })

  test('o envio numerado só aceita Pinta e Molda, com o pedido do mesmo item', async () => {
    const h = harness(kid)
    const studio = await h.routes.nativeFreeNumberedReserve.POST(
      request('livres/studio/obra/reservar', kidHeaders, { method: 'POST', body: '{}' }),
      { params: Promise.resolve({ tool: 'studio', itemId: 'obra' }) },
    )
    expect(studio.status).toBe(400)
    const malformed = await h.routes.nativeFreeNumberedReserve.POST(
      request('livres/molda/obra/reservar', kidHeaders, {
        method: 'POST',
        body: JSON.stringify({ tool: 'molda', itemId: 'outra' }),
      }),
      { params: Promise.resolve({ tool: 'molda', itemId: 'obra' }) },
    )
    expect(malformed.status).toBe(400)
    expect(h.calls).toEqual([])
  })
})
