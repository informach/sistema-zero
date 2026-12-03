import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para testar os handlers.
mock.module('server-only', () => ({}))

const { createHubRoutes } = await import('../src/routes/hub')

// Famílias e Escolas, lote 7: o BFF repassa o retorno da moderação e o pedido de revisão; recusa
// corpo inválido e sessão de suporte só de leitura antes de chamar o hub.

const ID = '9b2f1d1e-7a55-4c2e-9d0a-1f2e3d4c5b6a'

function montar(
  session: Record<string, unknown> = { id: 'aluno-1', role: 'customer', status: 'active' },
) {
  const chamadas: unknown[][] = []
  const routes = createHubRoutes({
    audience: 'kids',
    session: { getSession: async () => session },
    hub: {
      report: async (target: string, id: string, reason: string, operationId: string) => {
        chamadas.push(['protectedReport', target, id, reason, operationId])
        return { status: 201, body: { received: true } }
      },
      myModeration: async () => {
        chamadas.push(['myModeration'])
        return {
          status: 200,
          body: { unseen: 0, reportsState: 'protected_hold', reports: [], removed: [] },
        }
      },
      myModerationSeen: async () => {
        chamadas.push(['seen'])
        return { status: 200, body: { ok: true } }
      },
      appeal: async (target: string, id: string, message: string) => {
        chamadas.push(['appeal', target, id, message])
        return { status: 200, body: { ok: true } }
      },
    },
  } as never)
  return { routes, chamadas }
}

const pedido = (body: unknown) =>
  new Request(`https://kids.test/api/hub/threads/${ID}/appeal`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://kids.test' },
    body: JSON.stringify(body),
  })

describe('retorno da moderação no BFF', () => {
  test('lê os avisos e marca como vistos', async () => {
    const { routes, chamadas } = montar()
    expect((await routes.hubMyModeration.GET()).status).toBe(200)
    expect((await routes.hubMyModerationSeen.POST()).status).toBe(200)
    expect(chamadas).toEqual([['myModeration'], ['seen']])
  })

  test('pedido de revisão: repassa o texto aparado; corpo vazio ou grande demais é recusado', async () => {
    const { routes, chamadas } = montar()
    const ok = await routes.hubThreadAppeal.POST(pedido({ message: '  Era sem querer.  ' }), {
      params: Promise.resolve({ id: ID }),
    })
    expect(ok.status).toBe(200)
    expect(chamadas).toEqual([['appeal', 'thread', ID, 'Era sem querer.']])
    for (const body of [{ message: '   ' }, { message: 'x'.repeat(1001) }, {}]) {
      const res = await routes.hubCommentAppeal.POST(pedido(body), {
        params: Promise.resolve({ id: ID }),
      })
      expect(res.status).toBe(400)
    }
    expect(chamadas).toHaveLength(1)
  })

  test('sessão de suporte só de leitura não pede revisão nem marca visto', async () => {
    const { routes, chamadas } = montar({
      id: 'aluno-1',
      role: 'customer',
      status: 'active',
      act: { sub: 'equipe-1', mode: 'readonly' },
    })
    const seen = await routes.hubMyModerationSeen.POST()
    const appeal = await routes.hubThreadAppeal.POST(pedido({ message: 'volta' }), {
      params: Promise.resolve({ id: ID }),
    })
    expect(seen.status).toBeGreaterThanOrEqual(400)
    expect(appeal.status).toBeGreaterThanOrEqual(400)
    expect(chamadas).toEqual([])
  })
})

describe('intake protegido no BFF', () => {
  test('preserva operação do cliente e responde só recibo; não aceita prova, destinatário ou motivo vazio', async () => {
    const { routes, chamadas } = montar(),
      operationId = crypto.randomUUID(),
      ctx = { params: Promise.resolve({ id: ID }) }
    const response = await routes.hubThreadReport.POST(
      pedido({ operationId, reason: '  Relato privado  ' }),
      ctx,
    )
    expect(response.status).toBe(201)
    expect(await response.json()).toEqual({ received: true })
    expect(chamadas).toEqual([['protectedReport', 'thread', ID, 'Relato privado', operationId]])
    for (const body of [
      { reason: 'sem operação' },
      { operationId, reason: ' ' },
      { operationId, reason: 'privado', automaticConflicts: [ID] },
      { operationId, reason: 'privado', actor: { accountId: ID } },
    ])
      expect((await routes.hubCommentReport.POST(pedido(body), ctx)).status).toBe(400)
    expect(chamadas).toHaveLength(1)
  })
  test('suporte somente leitura não envia relato em nome do aluno', async () => {
    const { routes, chamadas } = montar({
      id: ID,
      role: 'customer',
      status: 'active',
      act: { sub: 'operador', mode: 'readonly' },
    })
    expect(
      (
        await routes.hubThreadReport.POST(
          pedido({ operationId: crypto.randomUUID(), reason: 'Privado' }),
          { params: Promise.resolve({ id: ID }) },
        )
      ).status,
    ).toBeGreaterThanOrEqual(400)
    expect(chamadas).toEqual([])
  })
})
