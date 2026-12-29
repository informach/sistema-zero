import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'

mock.module('server-only', () => ({}))
const { createConversationBroadcastRoutes } = await import('../src/server/conversation-broadcasts')
const id = randomUUID(),
  profileId = randomUUID(),
  at = '2026-12-02T12:00:00.000000Z',
  summary = {
    id,
    authorId: randomUUID(),
    authorName: 'Equipe',
    title: 'Aviso',
    audience: { kind: 'kids' },
    state: 'draft',
    createdAt: at,
    confirmedAt: null,
    cancelledAt: null,
    isAuthor: true,
    recipients: 1,
    pending: 1,
    delivered: 0,
    cancelled: 0,
    read: 0,
    preparation: { expectedRecipients: 1, complete: true },
  },
  detail = {
    ...summary,
    body: 'Vamos criar?',
    manifestHash: 'a'.repeat(64),
    items: [
      {
        subject: { kind: 'learner_profile', profileId },
        displayName: 'Lia',
        conversationId: randomUUID(),
        status: 'pending',
        cancellationReason: null,
        read: false,
      },
    ],
    matchingRecipients: 1,
    nextCursor: null,
  },
  context = (path: string[] = []) => ({ params: Promise.resolve({ path }) }),
  post = (body: unknown) =>
    new Request('http://admin.test/x', { method: 'POST', body: JSON.stringify(body) })

test('preparar/confirmar encaminham somente comando e revisão vistos; nenhum destino ou prova do navegador', async () => {
  const calls: unknown[] = [],
    routes = createConversationBroadcastRoutes({
      fetch: async (path, opts) => {
        calls.push({ path, body: opts.body })
        return { status: 200, body: detail }
      },
    })
  const command = { id, title: 'Aviso', body: 'Vamos criar?', audience: { kind: 'kids' } }
  const prepared = await routes.POST(post(command), context())
  expect(prepared.status).toBe(200)
  expect(prepared.headers.get('cache-control')).toBe('private, no-store')
  expect(
    (
      await routes.POST(
        post({ expectedManifestHash: detail.manifestHash, expectedRecipients: 1 }),
        context([id, 'confirm']),
      )
    ).status,
  ).toBe(200)
  expect(calls).toEqual([
    { path: '/members/admin/teacher-threads/broadcasts', body: command },
    {
      path: `/members/admin/teacher-threads/broadcasts/${id}/confirm`,
      body: { expectedManifestHash: detail.manifestHash, expectedRecipients: 1 },
    },
  ])
  expect(
    (await routes.POST(post({ ...command, selection: { profileIds: [profileId] } }), context()))
      .status,
  ).toBe(400)
  expect((await routes.POST(post({}), context([id, 'confirm']))).status).toBe(400)
  expect(calls).toHaveLength(2)
})
test('paginação valida cursores e fonte fora do DTO não expõe dados internos', async () => {
  const queries: unknown[] = [],
    routes = createConversationBroadcastRoutes({
      fetch: async (_path, opts) => {
        queries.push(opts.query)
        return {
          status: 200,
          body: { items: [summary], nextCursor: null, preparedAuthority: { private: 'never' } },
        }
      },
    })
  const before = { createdAt: at, id },
    response = await routes.GET(
      new Request(`http://admin.test/x?before=${encodeURIComponent(JSON.stringify(before))}`),
      context(),
    )
  expect(response.status).toBe(503)
  expect(JSON.stringify(await response.json())).not.toContain('private')
  expect(queries).toEqual([{ state: 'confirmed', limit: 50, before: JSON.stringify(before) }])
  expect((await routes.GET(new Request('http://admin.test/x?offset=50'), context())).status).toBe(
    400,
  )
  expect(
    (await routes.GET(new Request('http://admin.test/x?before=broken'), context())).status,
  ).toBe(400)
  expect(queries).toHaveLength(1)
})
test('recusa atual é mantida sem cache; destino inválido não chega ao gateway', async () => {
  let calls = 0
  const routes = createConversationBroadcastRoutes({
    fetch: async () => {
      calls++
      return { status: 403, body: { error: { code: 'FORBIDDEN', message: 'Sem permissão' } } }
    },
  })
  const response = await routes.GET(new Request('http://admin.test/x'), context([id]))
  expect(response.status).toBe(403)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect((await routes.POST(post({}), context(['uuid-incorreto', 'retry']))).status).toBe(404)
  expect(calls).toBe(1)
})
