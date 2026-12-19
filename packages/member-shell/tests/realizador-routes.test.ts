import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes } = await import('../src/routes/activity-player')

const attemptId = randomUUID()
const linkId = randomUUID()
const TOKEN = 'A'.repeat(43)
const student = (act?: unknown): SessionUser =>
  ({
    id: randomUUID(),
    email: 'fixture@example.invalid',
    firstName: 'Fixture',
    lastName: '',
    role: 'customer',
    status: 'active',
    kids: {
      kind: 'student',
      sessionId: randomUUID(),
      deviceId: randomUUID(),
      grantId: randomUUID(),
    },
    activeProfile: { accountId: randomUUID() },
    ...(act ? { act } : {}),
  }) as SessionUser
const storage = {
  read: async (): Promise<never> => {
    throw new Error('sem bucket')
  },
  create: async (): Promise<never> => {
    throw new Error('sem bucket')
  },
}

function rotas(user: SessionUser | null, reply: { status: number; body: unknown }) {
  const calls: { path: string; method: string | undefined; body: unknown }[] = []
  const routes = createActivityPlayerRoutes({
    session: { getSession: async () => user },
    storage,
    gateway: async (path, options) => {
      calls.push({ path, method: options.method, body: options.body })
      return reply
    },
  })
  return { calls, routes }
}
const pedido = (method: string, body?: unknown) =>
  new Request('http://fixture/api/x', {
    method,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
const params = <T>(valor: T) => ({ params: Promise.resolve(valor) })

describe('o BFF do Realizador: links do resumo e sondagem', () => {
  test('gerar o link: o nível conferido vai ao Members e o 201 volta com o token', async () => {
    const criado = {
      id: linkId,
      level: 'scores',
      createdAt: '2027-02-01T13:00:00.000Z',
      expiresAt: '2027-03-03T13:00:00.000Z',
      token: TOKEN,
    }
    const { calls, routes } = rotas(student(), { status: 201, body: criado })
    const resposta = await routes.shareLinks.POST(
      pedido('POST', { level: 'scores' }),
      params({ attemptId }),
    )
    expect(resposta.status).toBe(201)
    expect(await resposta.json()).toEqual(criado)
    expect(calls).toEqual([
      {
        path: `/members/activity-attempts/${attemptId}/share-links`,
        method: 'POST',
        body: { level: 'scores' },
      },
    ])
    // Nível fora do contrato (o "Só você" não cria nada) não chega ao Members.
    const ruim = rotas(student(), { status: 201, body: criado })
    expect(
      (await ruim.routes.shareLinks.POST(pedido('POST', { level: 'me' }), params({ attemptId })))
        .status,
    ).toBe(400)
    expect(ruim.calls).toEqual([])
    // A sessão de suporte só consulta.
    const suporte = rotas(student({ sub: 'x' }), { status: 201, body: criado })
    expect(
      (
        await suporte.routes.shareLinks.POST(
          pedido('POST', { level: 'scores' }),
          params({ attemptId }),
        )
      ).status,
    ).toBe(403)
  })

  test('5 links vivos: o 409 passa como está; desfazer devolve 204', async () => {
    const cheio = rotas(student(), {
      status: 409,
      body: { error: { code: 'SHARE_LINKS_LIMIT', message: 'Desfaça um link.' } },
    })
    const r = await cheio.routes.shareLinks.POST(
      pedido('POST', { level: 'process' }),
      params({ attemptId }),
    )
    expect(r.status).toBe(409)
    expect(((await r.json()) as { error: { code: string } }).error.code).toBe('SHARE_LINKS_LIMIT')
    const { calls, routes } = rotas(student(), { status: 204, body: null })
    const desfeito = await routes.shareLink.DELETE(pedido('DELETE'), params({ attemptId, linkId }))
    expect(desfeito.status).toBe(204)
    expect(calls[0]).toMatchObject({
      path: `/members/activity-attempts/${attemptId}/share-links/${linkId}`,
      method: 'DELETE',
    })
    expect(
      (await routes.shareLink.DELETE(pedido('DELETE'), params({ attemptId, linkId: 'x' }))).status,
    ).toBe(404)
  })

  test('a sondagem: nunca feita é 404; gravar confere o corpo', async () => {
    const nunca = rotas(student(), { status: 404, body: null })
    expect((await nunca.routes.placement.GET(pedido('GET'))).status).toBe(404)
    const gravada = {
      objective: 'dia',
      suggested: 'intermediaria',
      chosen: 'base',
      updatedAt: '2027-02-01T13:00:00.000Z',
    }
    const { calls, routes } = rotas(student(), { status: 200, body: gravada })
    const r = await routes.placement.PUT(
      pedido('PUT', { objective: 'dia', suggested: 'intermediaria', chosen: 'base' }),
    )
    expect(r.status).toBe(200)
    expect(calls[0]).toMatchObject({ path: '/members/realizador/placement', method: 'PUT' })
    // As respostas nunca vão: o corpo é estrito.
    const comRespostas = rotas(student(), { status: 200, body: gravada })
    const ruim = await comRespostas.routes.placement.PUT(
      pedido('PUT', { objective: 'dia', suggested: null, chosen: 'base', answers: [0, 1] }),
    )
    expect(ruim.status).toBe(400)
    expect(comRespostas.calls).toEqual([])
  })
})
