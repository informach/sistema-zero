import { expect, test } from 'bun:test'
import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { REGULAR_SESSION_HEADER, SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { pensaBoardRoutes } from '../src/interfaces/http/routes/pensa-board.routes'

test('página na origem adulta conserva o ator titular e o cursor; consultas inválidas não chegam ao serviço', async () => {
  const accountId = crypto.randomUUID(),
    profileId = crypto.randomUUID(),
    sessionId = crypto.randomUUID()
  const after = { id: crypto.randomUUID(), updatedAt: '2027-01-01T00:00:00.123456Z' }
  const calls: unknown[] = []
  const unused = async (): Promise<never> => {
    throw Error('Porta não usada.')
  }
  const app = new Elysia().use(
    pensaBoardRoutes(
      {
        internalToken: 'test-internal',
        boards: {
          list: unused,
          get: unused,
          history: unused,
          version: unused,
          save: unused,
          delete: unused,
          openQuestions: unused,
          async page(actor, audience, input) {
            calls.push({ actor, audience, input })
            return { items: [], nextCursor: null }
          },
        },
      },
      'adult',
    ),
  )
  const headers = {
    'x-internal-token': 'test-internal',
    'x-auth-user-id': accountId,
    'x-auth-account-id': accountId,
    'x-auth-user-status': 'active',
    [OWNED_LEARNING_PROFILE_HEADER]: profileId,
    [REGULAR_SESSION_HEADER]: sessionId,
    [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60000).toISOString(),
  }
  const query = new URLSearchParams({ page: '1', limit: '24', after: JSON.stringify(after) })
  const response = await app.handle(
    new Request(`http://localhost/members/adult/pensa/boards?${query}`, { headers }),
  )
  if (response.status !== 200) throw Error(await response.text())
  expect(response.status).toBe(200)
  expect(calls).toMatchObject([
    {
      actor: { kind: 'owned_learner_profile', accountId, profileId, sessionId },
      audience: 'adult',
      input: { limit: 24, after },
    },
  ])
  for (const bad of ['page=1&limit=101', 'page=1&after=%7B', 'limit=24'])
    expect(
      (
        await app.handle(
          new Request(`http://localhost/members/adult/pensa/boards?${bad}`, { headers }),
        )
      ).status,
    ).toBe(422)
  expect(calls).toHaveLength(1)
})

test('entrada manual usa a identidade confiável e recusa ator enviado no documento', async () => {
  const profileId = crypto.randomUUID(),
    accountId = crypto.randomUUID(),
    boardId = crypto.randomUUID()
  let actor: unknown = null,
    writes = 0
  const app = new Elysia().use(
    pensaBoardRoutes(
      {
        internalToken: 'test-internal',
        boards: {
          async page() {
            return { items: [], nextCursor: null }
          },
          async list() {
            return []
          },
          async openQuestions() {
            return []
          },
          async get() {
            throw Error('unused')
          },
          async history() {
            return []
          },
          async version() {
            throw Error('unused')
          },
          async delete() {
            return { deleted: true }
          },
          async save(who, _audience, id, input) {
            actor = who
            writes++
            return {
              board: {
                id,
                document: input.document,
                revision: 1,
                updatedAt: new Date().toISOString(),
              },
              conflict: false,
            }
          },
        },
      },
      'kids',
    ),
  )
  const headers = {
    'x-internal-token': 'test-internal',
    'x-auth-kids-context': 'student',
    'x-auth-user-id': profileId,
    'x-auth-account-id': accountId,
    'x-auth-kids-session-id': crypto.randomUUID(),
    [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
    'content-type': 'application/json',
  }
  const input = { requestId: crypto.randomUUID(), baseRevision: 0, document: emptyPensaBoard() }
  expect(
    (
      await app.handle(
        new Request(`http://localhost/members/pensa/boards/${boardId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify(input),
        }),
      )
    ).status,
  ).toBe(200)
  expect(actor).toMatchObject({ kind: 'learner_profile', actor: { userId: accountId, profileId } })
  expect(
    (
      await app.handle(
        new Request(`http://localhost/members/pensa/boards/${boardId}`, {
          method: 'PUT',
          headers,
          body: JSON.stringify({ ...input, actor: { profileId: crypto.randomUUID() } }),
        }),
      )
    ).status,
  ).toBe(422)
  expect(writes).toBe(1)
  expect(
    (
      await app.handle(
        new Request(`http://localhost/members/pensa/boards/${boardId}`, {
          method: 'PUT',
          headers: { ...headers, 'x-auth-impersonator-id': crypto.randomUUID() },
          body: JSON.stringify(input),
        }),
      )
    ).status,
  ).toBeGreaterThanOrEqual(400)
  expect(writes).toBe(1)
})

test('as dúvidas em aberto vão para a leitura própria, não para um quadro chamado "open-questions"', async () => {
  const profileId = crypto.randomUUID(),
    accountId = crypto.randomUUID()
  let chamadas = 0,
    quadro = 0
  const app = new Elysia().use(
    pensaBoardRoutes(
      {
        internalToken: 'test-internal',
        boards: {
          async page() {
            return { items: [], nextCursor: null }
          },
          async list() {
            return []
          },
          async openQuestions() {
            chamadas++
            return []
          },
          async get() {
            quadro++
            throw Error('unused')
          },
          async history() {
            return []
          },
          async version() {
            throw Error('unused')
          },
          async delete() {
            return { deleted: true }
          },
          async save() {
            throw Error('unused')
          },
        },
      },
      'kids',
    ),
  )
  const res = await app.handle(
    new Request('http://localhost/members/pensa/boards/open-questions', {
      headers: {
        'x-internal-token': 'test-internal',
        'x-auth-kids-context': 'student',
        'x-auth-user-id': profileId,
        'x-auth-account-id': accountId,
        'x-auth-kids-session-id': crypto.randomUUID(),
        [SESSION_EXPIRATION_HEADER]: new Date(Date.now() + 60_000).toISOString(),
      },
    }),
  )
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual([])
  expect([chamadas, quadro]).toEqual([1, 0])
})
