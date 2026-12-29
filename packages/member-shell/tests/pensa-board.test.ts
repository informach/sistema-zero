import { expect, mock, test } from 'bun:test'
import { emptyPensaBoard } from '@sistemazero/core/pensa'

mock.module('server-only', () => ({}))
const { pensaBoardRoute } = await import('../src/routes/pensa-board')
type Members = Parameters<typeof pensaBoardRoute>[2]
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

/** O Pensa do Família: "Sugerir as missões a partir dos cartões" (17/12/2026). */
function missionsFixture(revision = 2) {
  const ideia = { id: crypto.randomUUID(), text: 'Tartaruga até o mar, fale com meu@email.com' }
  const desafio = { id: crypto.randomUUID(), text: 'Caranguejos atravessam a praia' }
  const fora = { id: crypto.randomUUID(), text: 'Texto que não foi escolhido' }
  const node = (item: { id: string; text: string }, slot: string) => ({
    id: item.id,
    kind: 'text',
    x: 40,
    y: 40,
    text: item.text,
    strokes: [],
    image: null,
    groupId: null,
    labels: ['segredo da etiqueta'],
    reference: null,
    role: 'idea',
    slot,
  })
  const paths: string[] = []
  let spent = 0,
    allowed = true,
    received = '',
    fail = false
  const members: Members = {
    async pensaBoardRequest(path) {
      paths.push(path)
      if (path.endsWith('/help-context'))
        return { status: 200, body: { text: ideia.text, role: 'idea', labels: [] } }
      return {
        status: 200,
        body: {
          id,
          revision,
          updatedAt: '2026-12-17T12:00:00.000Z',
          document: {
            ...emptyPensaBoard(),
            nodes: [node(ideia, 'ideia'), node(desafio, 'desafio'), node(fora, 'anotacao')],
          },
        },
      }
    },
    async aiUsageConsume() {
      spent++
      return { status: 200, body: { allowed, usedDay: 1, usedMonth: 1 } }
    },
  }
  const complete: NonNullable<Parameters<typeof pensaBoardRoute>[3]> = async (input) => {
    received = input.user
    if (fail) throw new Error('fora do ar')
    return input.schema.parse({
      missions: [
        { text: 'Fazer a tartaruga andar', from: ['c1'], later: false },
        { text: 'Pôr os caranguejos', from: ['c2', 'c9'], later: false },
        { text: 'Música da praia', from: [], later: true },
      ],
    })
  }
  const body = {
    requestId: crypto.randomUUID(),
    revision: 2,
    nodeIds: [ideia.id, desafio.id],
    time: '20min',
    device: 'celular',
  }
  return {
    members,
    complete,
    body,
    ideia,
    desafio,
    paths,
    spent: () => spent,
    received: () => received,
    limit: () => {
      allowed = false
    },
    failProvider: () => {
      fail = true
    },
  }
}
test('as missões usam só os textos escolhidos e devolvem os ids dos cartões', async () => {
  const f = missionsFixture()
  const res = await pensaBoardRoute(
    request(f.body),
    ['boards', id, 'missions'],
    f.members,
    f.complete,
  )
  expect(res.status).toBe(200)
  expect(await res.json()).toEqual({
    missions: [
      { text: 'Fazer a tartaruga andar', from: [f.ideia.id], later: false },
      { text: 'Pôr os caranguejos', from: [f.desafio.id], later: false },
      { text: 'Música da praia', from: [], later: true },
    ],
  })
  expect(f.paths).toEqual([`/${id}/help-context`, `/${id}`])
  expect(f.received()).not.toContain('meu@email.com')
  expect(f.received()).not.toContain('não foi escolhido')
  expect(f.received()).not.toContain('segredo da etiqueta')
  expect(f.received()).not.toContain(f.ideia.id)
  expect(f.spent()).toBe(1)
})
test('a revisão mudada recusa antes de gastar créditos', async () => {
  const f = missionsFixture(3)
  const res = await pensaBoardRoute(
    request(f.body),
    ['boards', id, 'missions'],
    f.members,
    f.complete,
  )
  expect(res.status).toBe(409)
  expect((await res.json()).error.creditsUsed).toBe(false)
  expect(f.spent()).toBe(0)
})
test('sem créditos não chama o provedor e diz que nada foi usado', async () => {
  const f = missionsFixture()
  f.limit()
  const res = await pensaBoardRoute(
    request(f.body),
    ['boards', id, 'missions'],
    f.members,
    f.complete,
  )
  expect(res.status).toBe(429)
  expect((await res.json()).error).toMatchObject({
    code: 'CREDITS_UNAVAILABLE',
    creditsUsed: false,
  })
  expect(f.received()).toBe('')
})
test('a falha depois do consumo não promete que os créditos ficaram', async () => {
  const f = missionsFixture()
  f.failProvider()
  const res = await pensaBoardRoute(
    request(f.body),
    ['boards', id, 'missions'],
    f.members,
    f.complete,
  )
  expect(res.status).toBe(503)
  expect((await res.json()).error).toEqual({
    message: 'Não deu para montar a sugestão agora.',
    creditsUsed: true,
  })
})
test('pedido com cartão repetido é recusado sem ir ao Members', async () => {
  const f = missionsFixture()
  const res = await pensaBoardRoute(
    request({ ...f.body, nodeIds: [f.ideia.id, f.ideia.id] }),
    ['boards', id, 'missions'],
    f.members,
    f.complete,
  )
  expect(res.status).toBe(400)
  expect(f.paths).toEqual([])
})
