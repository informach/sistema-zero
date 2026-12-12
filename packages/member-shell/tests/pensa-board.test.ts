import { expect, mock, test } from 'bun:test'
import { emptyPensaBoard } from '@sistemazero/core/pensa'

mock.module('server-only', () => ({}))
const { pensaBoardRoute } = await import('../src/routes/pensa-board')
type Members = Parameters<typeof pensaBoardRoute>[2]
test('a BFF encaminha somente uma página e recusa cursor inválido, limite e chaves repetidas', async () => {
  const after = { id: crypto.randomUUID(), updatedAt: '2027-01-01T00:00:00.123456Z' }
  const calls: { path: string; options: unknown }[] = []
  const members: Members = {
    async pensaBoardRequest(path, options) {
      calls.push({ path, options })
      return { status: 200, body: { items: [], nextCursor: null } }
    },
    async aiUsageConsume() {
      throw Error('A consulta não usa IA.')
    },
  }
  const query = new URLSearchParams({ page: '1', limit: '24', after: JSON.stringify(after) })
  const response = await pensaBoardRoute(
    new Request(`https://familia.test/api/pensa/boards?${query}`),
    ['boards'],
    members,
  )
  expect(response.status).toBe(200)
  expect(calls).toHaveLength(1)
  expect(calls[0]!.path).toBe('')
  const forwarded = calls[0]!.options as { query: { page: string; limit: number; after: string } }
  expect(forwarded.query.page).toBe('1')
  expect(forwarded.query.limit).toBe(24)
  expect(JSON.parse(forwarded.query.after)).toEqual(after)
  for (const bad of ['page=1&page=1', 'page=1&limit=101', 'page=1&after=%7B', 'profileId=another'])
    expect(
      (
        await pensaBoardRoute(
          new Request(`https://familia.test/api/pensa/boards?${bad}`),
          ['boards'],
          members,
        )
      ).status,
    ).toBe(400)
  expect(calls).toHaveLength(1)
})
const id = crypto.randomUUID(),
  nodeId = crypto.randomUUID()
function fixture() {
  const paths: string[] = []
  let generated = 0,
    spent = 0,
    status = 200,
    allowed = true,
    received = ''
  const members: Members = {
    async pensaBoardRequest(path) {
      paths.push(path)
      return {
        status,
        body: { text: 'Escreva para meu@email.com sobre minha ideia', role: 'idea', labels: [] },
      }
    },
    async aiUsageConsume() {
      spent++
      return { status: 200, body: { allowed, usedDay: 1, usedMonth: 1 } }
    },
  }
  const complete: NonNullable<Parameters<typeof pensaBoardRoute>[3]> = async (input) => {
    generated++
    received = input.user
    return input.schema.parse({ suggestion: 'Compare outra possibilidade.' })
  }
  return {
    members,
    paths,
    complete,
    counts: () => ({ generated, spent }),
    received: () => received,
    deny: () => {
      status = 403
    },
    limit: () => {
      allowed = false
    },
  }
}
function request(body: unknown, method = 'POST') {
  return new Request('http://localhost/api/pensa/boards', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}
test('quadro manual valida o documento e encaminha sem gastar ajuda de IA', async () => {
  const f = fixture()
  expect(
    (
      await pensaBoardRoute(
        request(
          { requestId: crypto.randomUUID(), baseRevision: 0, document: emptyPensaBoard() },
          'PUT',
        ),
        ['boards', id],
        f.members,
        f.complete,
      )
    ).status,
  ).toBe(200)
  expect(f.paths).toEqual([`/${id}`])
  expect(f.counts()).toEqual({ spent: 0, generated: 0 })
})
test('o cliente não envia autor, faixa, HTML de imagem nem documento desconhecido', async () => {
  const f = fixture()
  expect(
    (
      await pensaBoardRoute(
        request(
          {
            requestId: crypto.randomUUID(),
            baseRevision: 0,
            document: { ...emptyPensaBoard(), ownerId: crypto.randomUUID() },
          },
          'PUT',
        ),
        ['boards', id],
        f.members,
        f.complete,
      )
    ).status,
  ).toBe(400)
  expect(f.paths).toEqual([])
})
test('a ajuda respeita recusa de propriedade/faixa/consentimento antes do provedor', async () => {
  const f = fixture()
  f.deny()
  expect(
    (
      await pensaBoardRoute(
        request({
          requestId: crypto.randomUUID(),
          nodeId,
          revision: 1,
          question: 'Que outra ideia?',
        }),
        ['boards', id, 'help'],
        f.members,
        f.complete,
      )
    ).status,
  ).toBe(403)
  expect(f.counts()).toEqual({ spent: 0, generated: 0 })
})
test('limite de uso impede provedor e a resposta aceita é somente sugestão', async () => {
  const f = fixture()
  const body = { requestId: crypto.randomUUID(), nodeId, revision: 1, question: 'Que outra ideia?' }
  f.limit()
  expect(
    (await pensaBoardRoute(request(body), ['boards', id, 'help'], f.members, f.complete)).status,
  ).toBe(429)
  expect(f.counts()).toEqual({ spent: 1, generated: 0 })
  const ok = fixture()
  const result = await pensaBoardRoute(
    request(body),
    ['boards', id, 'help'],
    ok.members,
    ok.complete,
  )
  expect(await result.json()).toEqual({ suggestion: 'Compare outra possibilidade.' })
  expect(ok.received()).not.toContain('meu@email.com')
  expect(ok.paths).toEqual([`/${id}/help-context`])
  expect(ok.counts()).toEqual({ spent: 1, generated: 1 })
})

test('as dúvidas em aberto passam pelo BFF só no GET e no caminho exato', async () => {
  const f = fixture()
  const get = await pensaBoardRoute(
    new Request('http://x/api/pensa/boards/open-questions'),
    ['boards', 'open-questions'],
    f.members,
  )
  expect(get.status).toBe(200)
  expect(f.paths).toEqual(['/open-questions'])
  const put = await pensaBoardRoute(
    new Request('http://x/api/pensa/boards/open-questions', { method: 'PUT', body: '{}' }),
    ['boards', 'open-questions'],
    f.members,
  )
  expect(put.status).toBe(404)
  expect(f.paths).toEqual(['/open-questions'])
})
