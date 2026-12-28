import { describe, expect, test } from 'bun:test'
import type { SessionUser } from '../src/lib/types'
import { createLearningRoutes } from '../src/routes/learning'
import type { CallOpts } from '../src/server/gateway'

const user: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  email: '',
  firstName: 'Aluno',
  lastName: '',
  role: 'customer',
  status: 'active',
  activeProfile: { accountId: '22222222-2222-4222-8222-222222222222' },
}
const lessonId = '33333333-3333-4333-8333-333333333333'
const blockId = '44444444-4444-4444-8444-444444444444'
const progress = {
  revision: 'a'.repeat(32),
  answers: { prediction: 'a', observed: true },
  hintsUsed: 1,
  positionSeconds: null,
}
const context = { params: Promise.resolve({ lessonId, blockId }) }
function setup(current: SessionUser | null = user) {
  const calls: Array<{ path: string; opts: CallOpts }> = []
  const routes = createLearningRoutes({
    session: { getSession: async () => current },
    gateway: {
      gatewayFetch: async (path, opts) => {
        calls.push({ path, opts })
        return { status: 200, body: { ok: true } }
      },
    },
  })
  return { routes, calls }
}
function request(body: unknown, viewer: string | null = user.id) {
  return new Request('https://kids.test/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(viewer ? { 'x-sz-viewer': viewer } : {}) },
    body: JSON.stringify(body),
  })
}
describe('learning BFF boundary', () => {
  test('quiz forwards the stable nonce with its current viewer and rejects missing/changed scope', async () => {
    const { routes, calls } = setup(),
      operationId = '55555555-5555-4555-8555-555555555555',
      payload = { operationId, revision: 'quiz-revision', answers: { q1: ['a'] } }
    expect((await routes.quizAttempts.POST(request(payload), context)).status).toBe(200)
    expect((await routes.quizAttempts.POST(request(payload), context)).status).toBe(200)
    expect(calls.map((call) => call.opts.body)).toEqual([payload, payload])
    for (const invalid of [
      { answers: payload.answers },
      { ...payload, userId: user.id },
      { ...payload, operationId: 'invalid' },
    ])
      expect((await routes.quizAttempts.POST(request(invalid), context)).status).toBe(400)
    expect(
      (await routes.quizAttempts.POST(request(payload, 'different-viewer'), context)).status,
    ).toBe(409)
    expect(calls).toHaveLength(2)
  })

  test('quiz does not manufacture a confirmation from an empty successful upstream response', async () => {
    const routes = createLearningRoutes({
      session: { getSession: async () => user },
      gateway: { gatewayFetch: async () => ({ status: 200, body: undefined }) },
    })
    expect(
      (
        await routes.quizAttempts.POST(
          request({
            operationId: '55555555-5555-4555-8555-555555555555',
            revision: 'quiz-revision',
            answers: { q1: ['a'] },
          }),
          context,
        )
      ).status,
    ).toBe(502)
  })
  test('a retomada lê a aula atual com a mesma fronteira de sessão e sem cache', async () => {
    const { routes, calls } = setup(user)
    const req = new Request('https://kids.test/api', { headers: { 'x-sz-viewer': user.id } })
    const res = await routes.learningResume.GET(req, {
      params: Promise.resolve({ slug: 'curso-pais', lessonId }),
    })
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(calls[0]?.path).toBe(`/members/courses/curso-pais/lessons/${lessonId}`)
    expect(calls[0]?.opts.method).toBe('GET')
  })

  test('a retomada não aceita outra conta nem uma sessão expirada ou inativa', async () => {
    for (const [current, viewer, status] of [
      [null, user.id, 401],
      [user, 'outro', 409],
      [{ ...user, status: 'blocked' }, user.id, 403],
    ] as const) {
      const { routes, calls } = setup(current)
      const res = await routes.learningResume.GET(
        new Request('https://kids.test/api', { headers: { 'x-sz-viewer': viewer } }),
        { params: Promise.resolve({ slug: 'curso-pais', lessonId }) },
      )
      expect(res.status).toBe(status)
      expect(calls).toHaveLength(0)
    }
  })

  test('distingue registro de abertura e navegação explícita sem aceitar um dono do progresso', async () => {
    const { routes, calls } = setup()
    expect(
      (
        await routes.learningNavigation.POST(
          request({ sectionId: lessonId, opening: true }),
          context,
        )
      ).status,
    ).toBe(200)
    expect(calls[0]?.opts.body).toEqual({ sectionId: lessonId, opening: true })
    expect(
      (
        await routes.learningNavigation.POST(
          request({ sectionId: lessonId, opening: true, userId: user.id }),
          context,
        )
      ).status,
    ).toBe(400)
  })
  test('forwards validated answers to the fixed gateway route without accepting an owner', async () => {
    const { routes, calls } = setup()
    const response = await routes.learningProgress.POST(request(progress), context)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(calls).toEqual([
      {
        path: `/members/lessons/${lessonId}/blocks/${blockId}/learning-progress`,
        opts: { method: 'PUT', body: progress, signal: expect.any(AbortSignal) },
      },
    ])
    expect(
      (await routes.learningProgress.POST(request({ ...progress, userId: user.id }), context))
        .status,
    ).toBe(400)
    expect(calls).toHaveLength(1)
  })
  test('expired, read-only and switched profile sessions never reach the gateway', async () => {
    for (const current of [null, { ...user, act: { sub: 'admin', mode: 'readonly' as const } }]) {
      const { routes, calls } = setup(current)
      expect((await routes.learningProgress.POST(request(progress), context)).status).toBe(
        current ? 403 : 401,
      )
      expect(calls).toHaveLength(0)
    }
    for (const viewer of [null, 'another-profile']) {
      const { routes, calls } = setup()
      expect((await routes.learningProgress.POST(request(progress, viewer), context)).status).toBe(
        409,
      )
      expect(calls).toHaveLength(0)
    }
  })
  test('bounds payloads, rejects malformed IDs, non-finite positions and nested state', async () => {
    const { routes, calls } = setup()
    expect(
      (
        await routes.learningProgress.POST(
          request({ ...progress, answers: { big: 'a'.repeat(65000) } }),
          context,
        )
      ).status,
    ).toBe(413)
    expect(
      (
        await routes.learningProgress.POST(request(progress), {
          params: Promise.resolve({ lessonId: '../another', blockId }),
        })
      ).status,
    ).toBe(400)
    expect(
      (await routes.learningProgress.POST(request({ ...progress, positionSeconds: -1 }), context))
        .status,
    ).toBe(400)
    expect(
      (
        await routes.learningProgress.POST(
          request({ ...progress, answers: { nested: { secret: { deep: true } } } }),
          context,
        )
      ).status,
    ).toBe(400)
    expect(calls).toHaveLength(0)
  })
  test('project checks preserve profile, section and publication revision boundaries', async () => {
    const { routes, calls } = setup()
    const section = { params: Promise.resolve({ lessonId, sectionId: blockId }) }
    const payload = { revision: lessonId, project: { blocksState: { blocks: [] } } }
    const submission = request(payload)
    expect((await routes.learningProjectCheck.POST(submission, section)).status).toBe(200)
    expect(calls[0]).toEqual({
      path: `/members/lessons/${lessonId}/sections/${blockId}/project-check`,
      opts: { method: 'POST', body: payload, signal: submission.signal, timeoutMs: 165_000 },
    })
    expect(
      (await routes.learningProjectCheck.POST(request(payload, 'other-profile'), section)).status,
    ).toBe(409)
    expect(
      (await routes.learningProjectCheck.POST(request({ ...payload, passed: true }), section))
        .status,
    ).toBe(400)
    expect(
      (await routes.learningProjectCheck.POST(request({ ...payload, revision: 'stale' }), section))
        .status,
    ).toBe(400)
    expect(
      (
        await routes.learningProjectCheck.POST(
          request({ ...payload, project: 'x'.repeat(2 * 1024 * 1024) }),
          section,
        )
      ).status,
    ).toBe(413)
    expect(calls).toHaveLength(1)
  })
  test('a conferência da ação leva revisão e operationId, sem aceitar outro sujeito', async () => {
    const { routes, calls } = setup()
    const section = { params: Promise.resolve({ lessonId, sectionId: blockId }) }
    const operationId = '55555555-5555-4555-8555-555555555555'
    expect(
      (await routes.learningActionCheck.POST(request({ revision: lessonId, operationId }), section))
        .status,
    ).toBe(200)
    expect(calls[0]).toEqual({
      path: `/members/lessons/${lessonId}/sections/${blockId}/action-check`,
      opts: {
        method: 'POST',
        body: { revision: lessonId, operationId },
        signal: expect.any(AbortSignal),
      },
    })
    for (const body of [
      { revision: lessonId },
      { revision: lessonId, operationId: 'not-a-uuid' },
      { revision: lessonId, operationId, userId: user.id },
    ])
      expect((await routes.learningActionCheck.POST(request(body), section)).status).toBe(400)
    expect(
      (
        await routes.learningActionCheck.POST(
          request({ revision: lessonId, operationId }, 'other-profile'),
          section,
        )
      ).status,
    ).toBe(409)
    expect(calls).toHaveLength(1)
  })
  test('o aquecimento leva só a revisão, com a mesma fronteira de perfil', async () => {
    const { routes, calls } = setup()
    const section = { params: Promise.resolve({ lessonId, sectionId: blockId }) }
    expect(
      (await routes.learningProjectCheckWarm.POST(request({ revision: lessonId }), section)).status,
    ).toBe(200)
    expect(calls[0]).toEqual({
      path: `/members/lessons/${lessonId}/sections/${blockId}/project-check/warm`,
      opts: { method: 'POST', body: { revision: lessonId }, signal: expect.any(AbortSignal) },
    })
    expect(
      (
        await routes.learningProjectCheckWarm.POST(
          request({ revision: lessonId }, 'other-profile'),
          section,
        )
      ).status,
    ).toBe(409)
    expect(
      (
        await routes.learningProjectCheckWarm.POST(
          request({ revision: lessonId, project: {} }),
          section,
        )
      ).status,
    ).toBe(400)
    expect(calls).toHaveLength(1)
  })
  test('project checks forward a complete live context and reject partial or forged context', async () => {
    const { routes, calls } = setup()
    const section = { params: Promise.resolve({ lessonId, sectionId: blockId }) }
    const liveContext = {
      context: {
        kind: 'live',
        workspaceId: blockId,
        sessionId: lessonId,
        blockId,
        deviceId: user.id,
        writerEpoch: 3,
      },
      expectedWorkspaceRevision: 7,
    }
    const payload = { revision: lessonId, project: { id: blockId }, liveContext }
    const submission = request(payload)
    expect((await routes.learningProjectCheck.POST(submission, section)).status).toBe(200)
    expect(calls[0]?.opts).toEqual({
      method: 'POST',
      body: payload,
      signal: submission.signal,
      timeoutMs: 165_000,
    })
    for (const changed of [
      { ...liveContext, context: { ...liveContext.context, sessionId: null } },
      { ...liveContext, context: { ...liveContext.context, blockId: null } },
      { ...liveContext, context: { ...liveContext.context, author: true } },
      { ...liveContext, expectedWorkspaceRevision: -1 },
    ])
      expect(
        (
          await routes.learningProjectCheck.POST(
            request({ ...payload, liveContext: changed }),
            section,
          )
        ).status,
      ).toBe(400)
    expect(calls).toHaveLength(1)
  })
  test('navigation, help and attempts use the same session boundary and strict contracts', async () => {
    const { routes, calls } = setup()
    expect(
      (await routes.learningNavigation.POST(request({ sectionId: lessonId }), context)).status,
    ).toBe(200)
    expect(
      (
        await routes.learningHelp.POST(
          request({ sectionId: lessonId, body: 'Meu cacto não aparece.' }),
          context,
        )
      ).status,
    ).toBe(200)
    const { positionSeconds: _position, ...answer } = progress
    expect(
      (await routes.learningAttempt.POST(request({ ...answer, id: blockId }), context)).status,
    ).toBe(200)
    expect(calls.map((call) => call.opts.method)).toEqual(['PUT', 'POST', 'POST'])
    expect(
      (await routes.learningHelp.POST(request({ sectionId: lessonId, body: '   ' }), context))
        .status,
    ).toBe(400)
  })

  test('a pergunta leva o minuto do vídeo (Lote 10), inteiro e dentro de um dia', async () => {
    const { routes, calls } = setup()
    const ask = (videoSecond: unknown) =>
      routes.learningHelp.POST(
        request({ sectionId: lessonId, body: 'No minuto 3 some.', videoSecond }),
        context,
      )
    expect((await ask(185)).status).toBe(200)
    expect(calls.at(-1)?.opts.body).toEqual({
      sectionId: lessonId,
      body: 'No minuto 3 some.',
      videoSecond: 185,
    })
    for (const bad of [-1, 3.5, 86_401, '185']) expect((await ask(bad)).status).toBe(400)
  })
})

test('Pensa: envio exige sessão, viewer, revisão e nonce; leitura não inventa quadro vazio', async () => {
  const { routes, calls } = setup()
  const payload = {
    operationId: crypto.randomUUID(),
    revision: 'a'.repeat(32),
    board: { version: 1, title: 'Ideias', nodes: [], links: [] },
  }
  expect((await routes.pensaSubmit.POST(request(payload), context)).status).toBe(200)
  expect(calls[0]?.path).toBe(`/members/lessons/${lessonId}/blocks/${blockId}/pensa-submission`)
  expect((await routes.pensaSubmit.POST(request(payload, 'outro'), context)).status).toBe(409)
  expect(
    (await routes.pensaSubmit.POST(request({ ...payload, profileId: user.id }), context)).status,
  ).toBe(400)
  const get = (viewer: string) =>
    new Request('https://kids.test/api', { headers: { 'x-sz-viewer': viewer } })
  expect((await routes.pensaSubmissionGet.GET(get('outro'), context)).status).toBe(409)
  expect((await routes.pensaSubmissionGet.GET(get(user.id), context)).status).toBe(502)
  const valid = createLearningRoutes({
    session: { getSession: async () => user },
    gateway: { gatewayFetch: async () => ({ status: 200, body: { board: null } }) },
  })
  const first = await valid.pensaSubmissionGet.GET(get(user.id), context)
  expect(first.status).toBe(200)
  expect(first.headers.get('cache-control')).toBe('private, no-store')
  expect(await first.json()).toEqual({ board: null })
})

describe('uma conferência nova após a indisponibilidade de identidade na abertura', () => {
  const unavailable = { status: 503, body: { error: { code: 'LEARNING_IDENTITY_UNAVAILABLE' } } }
  function fixture(
    first: { status: number; body: unknown; retryAfter?: string } = unavailable,
    change = false,
  ) {
    let sessions = 0
    const calls: CallOpts[] = []
    const routes = createLearningRoutes({
      session: {
        getSession: async () => (change && sessions++ > 0 ? { ...user, id: blockId } : user),
      },
      gateway: {
        gatewayFetch: async (_path, opts) => {
          calls.push(opts)
          return calls.length === 1 ? first : { status: 200, body: { ok: true } }
        },
      },
    })
    return {
      calls,
      read: () =>
        routes.learningResume.GET(request({}), {
          params: Promise.resolve({ slug: 'curso', lessonId }),
        }),
      navigate: (opening = false) =>
        routes.learningNavigation.POST(request({ sectionId: blockId, opening }), context),
    }
  }
  test('GET e abertura retomam uma vez, conservando corpo e sinal', async () => {
    for (const read of [true, false]) {
      const f = fixture()
      expect((await (read ? f.read() : f.navigate(true))).status).toBe(200)
      expect(f.calls).toHaveLength(2)
      expect(f.calls[1]?.signal).toBe(f.calls[0]?.signal)
      expect(f.calls[1]?.body).toEqual(f.calls[0]?.body)
      expect(f.calls[1]?.timeoutMs).toBeLessThanOrEqual(3000)
    }
  })
  test('não reenvia transição, recusa, resposta incerta, indisponibilidade com prazo ou troca de perfil', async () => {
    const change = fixture(unavailable, true)
    expect((await change.navigate(true)).status).toBe(409)
    expect(change.calls).toHaveLength(1)
    const step = fixture()
    expect((await step.navigate()).status).toBe(503)
    expect(step.calls).toHaveLength(1)
    for (const reason of [
      { ...unavailable, status: 403 },
      { ...unavailable, retryAfter: '2' },
      { status: 503, body: undefined },
      { status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } },
    ]) {
      const f = fixture(reason)
      expect((await f.navigate(true)).status).toBe(reason.status)
      expect(f.calls).toHaveLength(1)
    }
  })
})
