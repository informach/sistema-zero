import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { REGULAR_SESSION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { ConversationHistoryAdminService } from '../src/application/teacher-threads/conversation-history-admin.service'
import { ConversationSourceConflictError } from '../src/domain/conversations/conversation-source-control'
import { buildErrorResponse } from '../src/interfaces/http/error-handler'
import { conversationHistoryAdminRoutes } from '../src/interfaces/http/routes/conversation-history-admin.routes'

const token = 'conversation-history-internal-test'
const userId = randomUUID(),
  sessionId = randomUUID()
const at = Date.parse('2027-01-10T15:00:00.000Z')
const sha = 'a'.repeat(64)
function app() {
  let available = true,
    role: 'admin' | 'staff' = 'admin'
  let conflict = false
  const calls: { method: string; actor: unknown; command: unknown }[] = []
  const unsupported = async () => {
    throw new Error('Operação inesperada no teste de borda.')
  }
  const service = new ConversationHistoryAdminService({
    clock: () => new Date(at),
    authority: {
      read: async (request) => {
        if (!available) throw new Error('Auth indisponível')
        return {
          state: 'resolved',
          request,
          role,
          userVersion: 1,
          checkedAt: new Date(at).toISOString(),
          validUntil: new Date(at + 2000).toISOString(),
        }
      },
    },
    index: {
      read: async (authority, query) => {
        calls.push({ method: 'index', actor: authority.request.actor, command: query })
        return {
          source: { mode: 'frozen', version: 1, operationId: randomUUID() },
          plans: [],
          nextCursor: null,
        }
      },
    },
    plans: { capture: unsupported, read: unsupported },
    activation: {
      activate: async (authority, command) => {
        calls.push({ method: 'activate', actor: authority.request.actor, command })
        if (conflict) throw new ConversationSourceConflictError()
        return {
          operationId: command.id,
          source: { mode: 'canonical', version: 2, operationId: command.id },
          performedBy: authority.request.actor.userId,
          createdAt: new Date(at).toISOString(),
          state: 'recorded',
          manifestHash: sha,
        }
      },
    },
    cases: { execute: unsupported },
    classifier: { execute: unsupported },
    backups: { execute: unsupported },
    imports: { execute: unsupported },
    freeze: { execute: unsupported },
    reconciliation: { execute: unsupported },
  })
  const server = new Elysia()
    .onError({ as: 'global' }, ({ code, error, set }) => {
      const result = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
      set.status = result.status
      return result.body
    })
    .use(
      conversationHistoryAdminRoutes({ service, internalToken: token, requireAdminEnabled: true }),
    )
  const headers = {
    'x-internal-token': token,
    'x-auth-user-id': userId,
    'x-auth-user-role': 'admin',
    'x-auth-user-status': 'active',
    [REGULAR_SESSION_HEADER]: sessionId,
    'content-type': 'application/json',
  }
  function call(path: string, options: { body?: unknown; headers?: Record<string, string> } = {}) {
    return server.handle(
      new Request(`http://members.test/members/admin/conversation-history${path}`, {
        method: options.body === undefined ? 'GET' : 'POST',
        headers: { ...headers, ...options.headers },
        ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      }),
    )
  }
  return {
    calls,
    call,
    setRole(value: 'admin' | 'staff') {
      role = value
    },
    setAvailable(value: boolean) {
      available = value
    },
    setConflict() {
      conflict = true
    },
  }
}
const command = () => ({
  id: randomUUID(),
  action: 'activate',
  expectedVersion: 1,
  plans: [{ planId: randomUUID(), expectedPlanHash: sha }],
  reason: 'Ativação depois da conferência completa do histórico.',
})

describe('P1-02: fronteira administrativa do histórico de conversas', () => {
  test('index readonly e ativação usam sessão regular real da borda, sem provas do corpo e sem cache', async () => {
    const target = app()
    const read = await target.call('?limit=10')
    expect(read.status).toBe(200)
    expect(read.headers.get('cache-control')).toBe('private, no-store')
    const body = command()
    const result = await target.call('/source/activate', { body })
    expect(result.status).toBe(200)
    expect(target.calls).toEqual([
      { method: 'index', actor: { userId, sessionId }, command: { limit: 10 } },
      { method: 'activate', actor: { userId, sessionId }, command: body },
    ])
  })

  test('suporte, sessão Kids e fonte delegada não chegam ao caso de uso', async () => {
    const overrides: Record<string, string>[] = [
      { 'x-auth-impersonator-id': randomUUID() },
      { 'x-auth-kids-context': 'parent' },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-account-id': randomUUID() },
      { [REGULAR_SESSION_HEADER]: '' },
      { 'x-internal-token': 'outro' },
    ]
    for (const headers of overrides) {
      const target = app()
      expect(
        (await target.call('/source/activate', { body: command(), headers })).status,
      ).toBeGreaterThanOrEqual(401)
      expect(target.calls).toEqual([])
    }
  })

  test('papel revogado no Auth não é suprido pelo header antigo; corpo com autoridade extra é inválido', async () => {
    const target = app()
    target.setRole('staff')
    expect((await target.call('/source/activate', { body: command() })).status).toBe(403)
    target.setRole('admin')
    expect(
      (
        await target.call('/source/activate', {
          body: { ...command(), authority: { role: 'admin' } },
        })
      ).status,
    ).toBe(400)
    expect(target.calls).toEqual([])
  })

  test('conflito continua409 e indisponibilidade da autoridade não se torna aprovação', async () => {
    const target = app()
    target.setConflict()
    expect((await target.call('/source/activate', { body: command() })).status).toBe(409)
    target.setAvailable(false)
    expect((await target.call('/source/activate', { body: command() })).status).toBe(503)
    expect(target.calls).toHaveLength(1)
  })
})
