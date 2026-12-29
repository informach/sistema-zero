import { expect, test } from 'bun:test'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { SESSION_EXPIRATION_HEADER } from '@sistemazero/core/security'
import { Elysia } from 'elysia'
import { pensaBoardRoutes } from '../src/interfaces/http/routes/pensa-board.routes'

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
