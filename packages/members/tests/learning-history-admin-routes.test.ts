import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import type { LearningHistoryService } from '../src/application/learning-history/learning-history.service'
import { HistoryClassificationConflictError } from '../src/domain/conversations/conversation-history-classification'
import { LessonHistoryLearnerGateRequiredError } from '../src/domain/learning-history/lesson-history'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { learningHistoryAdminRoutes } from '../src/interfaces/http/routes/learning-history-admin.routes'

const token = 'historico-token-interno'
const userId = randomUUID(),
  sessionId = randomUUID()
const team = (role: string): Record<string, string> => ({
  'x-internal-token': token,
  'x-auth-user-id': userId,
  'x-auth-user-role': role,
  'x-auth-user-status': 'active',
  [REGULAR_SESSION_HEADER]: sessionId,
  'content-type': 'application/json',
})
const sha = 'a'.repeat(64)

type Service = Pick<LearningHistoryService, keyof LearningHistoryService>

function app(options: { fail?: Error; internalToken?: string | undefined } = {}) {
  const calls: { method: string; args: unknown[] }[] = []
  const service = new Proxy({} as Service, {
    get:
      (_, method: string) =>
      async (...args: unknown[]) => {
        calls.push({ method, args })
        if (options.fail) throw options.fail
        return { ok: method }
      },
  })
  const internalToken = 'internalToken' in options ? options.internalToken : token
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(learningHistoryAdminRoutes({ service, internalToken, requireAdminEnabled: true }))
  const call = (method: string, path: string, headers: Record<string, string>, body?: unknown) =>
    server.handle(
      new Request(`http://members.test/members/admin/learning-history${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
    )
  return { call, calls }
}

const capture = () => ({ id: randomUUID(), after: null, limit: 50, reason: 'Primeira coorte' })
const classify = () => ({
  items: [
    {
      id: randomUUID(),
      planId: randomUUID(),
      subjectId: randomUUID(),
      expectedPlanHash: sha,
      expectedSourceHash: sha,
      expectedIdentityHash: sha,
      replaces: null,
      reason: 'Conferido com o histórico da família.',
      confirmLearnerHistory: false,
      decision: { state: 'needs_review' },
    },
  ],
})

describe('rotas administrativas da classificação do histórico de aulas', () => {
  test('administração lê, captura, confere e decide com o ator da borda, sem cache', async () => {
    const { call, calls } = app()
    const planId = randomUUID()
    const cases: [string, string, unknown?][] = [
      ['GET', '/coverage'],
      ['POST', '/plans', capture()],
      ['GET', `/plans/${planId}`],
      ['GET', `/plans/${planId}/preview`],
      ['POST', '/decisions', classify()],
    ]
    for (const [method, path, body] of cases) {
      const response = await call(method, path, team('admin'), body)
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
    }
    expect(calls.map((row) => row.method)).toEqual([
      'coverage',
      'capture',
      'read',
      'preview',
      'classify',
    ])
    for (const row of calls) expect(row.args[0]).toEqual({ userId, sessionId })
    expect(calls[2]?.args[1]).toBe(planId)
  })

  test('suporte, equipe sem papel admin, perfil, Kids, aparelho e conta delegada são recusados', async () => {
    const denied: Record<string, string>[] = [
      team('staff'),
      { ...team('admin'), 'x-auth-impersonator-id': randomUUID() },
      { ...team('admin'), 'x-auth-impersonation-mode': 'write' },
      { ...team('admin'), 'x-auth-kids-context': 'student' },
      { ...team('admin'), 'x-auth-kids-session-id': randomUUID() },
      { ...team('admin'), 'x-auth-desktop-device-id': randomUUID() },
      { ...team('admin'), 'x-auth-account-id': randomUUID() },
      { ...team('admin'), 'x-auth-user-status': 'disabled' },
    ]
    for (const headers of denied) {
      const { call, calls } = app()
      for (const [method, path, body] of [
        ['GET', '/coverage'],
        ['POST', '/decisions', classify()],
      ] as const) {
        const response = await call(method, path, headers, body)
        expect(response.status).toBe(403)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
      }
      expect(calls.length).toBe(0)
    }
  })

  test('sem sessão regular, sem token interno ou com token errado nada chega ao serviço', async () => {
    const { [REGULAR_SESSION_HEADER]: _, ...noSession } = team('admin')
    const missing = app()
    expect((await missing.call('GET', '/coverage', noSession)).status).toBe(401)
    expect(missing.calls.length).toBe(0)
    const wrong = app()
    expect(
      (await wrong.call('GET', '/coverage', { ...team('admin'), 'x-internal-token': 'outro' }))
        .status,
    ).toBe(401)
    expect(wrong.calls.length).toBe(0)
    const unset = app({ internalToken: undefined })
    expect((await unset.call('GET', '/coverage', team('admin'))).status).toBe(503)
    expect(unset.calls.length).toBe(0)
  })

  test('corpo com campo extra, lote vazio ou nonce repetido é 400 antes do serviço', async () => {
    const { call, calls } = app()
    const twice = classify()
    twice.items.push({ ...(twice.items[0] as (typeof twice.items)[0]), subjectId: randomUUID() })
    for (const [path, body] of [
      ['/plans', { ...capture(), extra: true }],
      ['/plans', { ...capture(), limit: 201 }],
      ['/decisions', { items: [] }],
      ['/decisions', twice],
      ['/decisions', { items: [{ ...classify().items[0], reason: 'curto' }] }],
    ] as const) {
      const response = await call('POST', path, team('superadmin'), body)
      expect(response.status).toBe(400)
    }
    expect((await call('GET', '/plans/nao-uuid', team('admin'))).status).toBe(400)
    expect(calls.length).toBe(0)
  })

  test('gate das crianças e conflito saem com o código próprio', async () => {
    const gate = app({ fail: new LessonHistoryLearnerGateRequiredError() })
    const gated = await gate.call('POST', '/decisions', team('admin'), classify())
    expect(gated.status).toBe(409)
    expect(((await gated.json()) as { error: { code: string } }).error.code).toBe(
      'HISTORY_LEARNER_GATE_REQUIRED',
    )
    const conflict = app({ fail: new HistoryClassificationConflictError() })
    const response = await conflict.call('POST', '/plans', team('admin'), capture())
    expect(response.status).toBe(409)
    expect(((await response.json()) as { error: { code: string } }).error.code).toBe(
      'HISTORY_CLASSIFICATION_CONFLICT',
    )
  })
})
