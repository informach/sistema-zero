import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'

mock.module('server-only', () => ({}))
const { createConversationGalleryReviewRead } = await import(
  '../src/server/conversation-gallery-review'
)
const id = randomUUID(),
  requestId = randomUUID(),
  base = Date.parse('2026-12-02T12:00:00Z'),
  context = { params: Promise.resolve({ id, itemId: 'criacao-1' }) },
  request = () => new Request(`http://admin.test/x?requestId=${requestId}&version=previous`),
  receipt = () => ({
    item: {
      storageKey: 'private-main',
      parts: [{ hash: 'a'.repeat(64), storageKey: 'private-part' }],
    },
    checkedAt: new Date(base).toISOString(),
    validUntil: new Date(base + 2000).toISOString(),
  })

test('galeria assina somente itens da fonte autorizada por conversa e não devolve chaves', async () => {
  const calls: unknown[] = [],
    signed: string[] = []
  const get = createConversationGalleryReviewRead({
    clock: () => base,
    fetch: async (path, options) => {
      calls.push({ path, query: options?.query })
      return { status: 200, body: receipt() }
    },
    sign: async (key) => {
      signed.push(key)
      return `https://files.example.test/${key}`
    },
  })
  const response = await get(request(), context)
  expect(response.status).toBe(200)
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(calls).toEqual([
    {
      path: `/members/admin/teacher-threads/${id}/submission/gallery/criacao-1`,
      query: { version: 'previous', requestId },
    },
  ])
  expect(signed).toEqual(['private-main', 'private-part'])
  expect(await response.json()).toEqual({
    url: 'https://files.example.test/private-main',
    parts: [{ hash: 'a'.repeat(64), url: 'https://files.example.test/private-part' }],
  })
})
test('recusa ou corpo inválido da fonte não gera URL nem aceita owner no navegador', async () => {
  let signed = 0,
    fetched = 0,
    status = 403
  const get = createConversationGalleryReviewRead({
    clock: () => base,
    fetch: async () => {
      fetched++
      return {
        status,
        body:
          status === 200 ? { ...receipt(), owner: 'inventado' } : { error: { code: 'FORBIDDEN' } },
      }
    },
    sign: async () => {
      signed++
      return 'https://files.example.test/never'
    },
  })
  expect((await get(request(), context)).status).toBe(403)
  status = 200
  expect((await get(request(), context)).status).toBe(503)
  expect(
    (await get(new Request(`http://admin.test/x?requestId=${requestId}&accountId=${id}`), context))
      .status,
  ).toBe(400)
  expect(fetched).toBe(2)
  expect(signed).toBe(0)
})
test('prazo original vence na assinatura: nenhuma resposta parcial ou URL é liberada', async () => {
  let now = base,
    signed = 0
  const get = createConversationGalleryReviewRead({
    clock: () => now,
    fetch: async () => ({ status: 200, body: receipt() }),
    sign: async () => {
      if (++signed === 2) now = base + 2001
      return 'https://files.example.test/private'
    },
  })
  const response = await get(request(), context)
  expect(response.status).toBe(503)
  expect(JSON.stringify(await response.json())).not.toContain('https://')
  expect(signed).toBe(2)
})
