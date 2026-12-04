import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { handleFamilyOrderAction } from '../../src/server/family-order/http'
import {
  FamilyOrderConflictError,
  FamilyOrderNotFoundError,
  OrderDependencyUnavailableError,
  pendingFamilyAuthority,
} from '../../src/server/family-order/ports'

const TOKEN = 'funnel-internal-token-p105-http'
type Orders = Parameters<typeof handleFamilyOrderAction>[2]['orders']
type Riders = Parameters<typeof handleFamilyOrderAction>[2]['riders']

function call(
  action: string,
  body: unknown,
  orders: Partial<Orders>,
  token: string | null = TOKEN,
  riders: Partial<Riders> = {},
) {
  const headers: Record<string, string> = { 'content-type': 'application/json' }
  if (token) headers['x-internal-token'] = token
  return handleFamilyOrderAction(
    new Request(`http://funnel.test/api/internal/family-orders/${action}`, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    }),
    action,
    { internalToken: TOKEN, orders: orders as Orders, riders: riders as Riders },
  )
}

describe('P1-05: rota interna do pedido familiar', () => {
  test('sem o token interno do funil não chega ao serviço', async () => {
    let reached = false
    const orders = {
      attention: async () => {
        reached = true
        return { orders: [], nextCursor: null }
      },
    }
    expect((await call('attention', {}, orders, null)).status).toBe(401)
    expect((await call('attention', {}, orders, 'outro-token')).status).toBe(401)
    expect(reached).toBe(false)
  })

  test('dependência aberta responde 503 com o nome da etapa, sem simular a família', async () => {
    const orders = {
      create: async () => {
        await pendingFamilyAuthority.buyerFamily(randomUUID())
        throw new Error('inalcançável')
      },
    }
    const response = await call('create', {}, orders)
    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('30')
    const body = (await response.json()) as { error: { code: string; dependency: string } }
    expect(body.error).toMatchObject({ code: 'FAMILY_ORDER_DEPENDENCY', dependency: 'P1-02' })
  })

  test('atenção encaminha a paginação e devolve a posição com precisão SQL', async () => {
    const cursor = { createdAt: '2026-11-01T01:02:03.123456Z', orderId: randomUUID() }
    const input = { limit: 100, after: cursor }
    let seen: unknown
    const response = await call('attention', input, {
      attention: async (body) => {
        seen = body
        return { orders: [], nextCursor: cursor }
      },
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(seen).toEqual(input)
    expect(await response.json()).toEqual({ orders: [], nextCursor: cursor })
  })

  test('opções do crédito do curso: encaminha o corpo e recusa inválido com 422', async () => {
    const input = { accountId: randomUUID(), baseNetCents: 319000 }
    let seen: unknown
    const option = {
      paymentId: randomUUID(),
      ownerAccountId: input.accountId,
      name: 'Curso',
      accessEndsAt: null,
      paidCents: 19700,
      creditCents: 19700,
      unusedCents: 0,
      coversFirstMonth: false,
      refusal: null,
    }
    const response = await call('course-credit-options', input, {
      courseCreditOptions: async (body) => {
        seen = body
        return { options: [option] }
      },
    })
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(seen).toEqual(input)
    expect(await response.json()).toEqual({ options: [option] })
    const invalid = await call(
      'course-credit-options',
      {},
      {
        courseCreditOptions: async (body) => {
          z.strictObject({ accountId: z.uuid() }).parse(body)
          return { options: [] }
        },
      },
    )
    expect(invalid.status).toBe(422)
  })

  test('ação desconhecida, corpo inválido, conflito e consulta sem cache', async () => {
    expect((await call('pagar', {}, {})).status).toBe(404)
    expect((await call('status', { accountId: 'x' }, {})).status).toBe(422)
    const conflict = {
      create: async () => {
        throw new FamilyOrderConflictError('Já existe um pedido aguardando pagamento.')
      },
    }
    expect((await call('create', {}, conflict)).status).toBe(409)
    const dependency = {
      selectProfiles: async () => {
        throw new OrderDependencyUnavailableError('P1-02', 'Escolha de perfis depende da P1-02.')
      },
    }
    expect((await call('select-profiles', {}, dependency)).status).toBe(503)
    const accountId = randomUUID()
    const orderId = randomUUID()
    const seen: string[] = []
    const status = {
      status: async (account: string, order: string) => {
        seen.push(account, order)
        return { orderId: order } as Awaited<ReturnType<Orders['status']>>
      },
    }
    const response = await call('status', { accountId, orderId }, status)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(seen).toEqual([accountId, orderId])
  })

  test('extras na mensalidade: listar e retirar chegam à fila com o corpo inteiro', async () => {
    const seen: [string, unknown][] = []
    const riders = {
      list: async (body: unknown) => {
        seen.push(['list', body])
        return { riders: [] }
      },
      leave: async (body: unknown) => {
        seen.push(['leave', body])
        throw new FamilyOrderNotFoundError('Criança extra não encontrada.')
      },
    }
    const listBody = { accountId: randomUUID(), familyId: randomUUID() }
    const listed = await call('recurring-riders', listBody, {}, TOKEN, riders)
    expect(listed.status).toBe(200)
    expect(listed.headers.get('cache-control')).toBe('private, no-store')
    expect(await listed.json()).toEqual({ riders: [] })
    const leaveBody = { ...listBody, orderId: randomUUID(), componentId: randomUUID() }
    const left = await call('recurring-rider-leave', leaveBody, {}, TOKEN, riders)
    expect(left.status).toBe(404)
    expect(seen).toEqual([
      ['list', listBody],
      ['leave', leaveBody],
    ])
    expect((await call('recurring-riders', listBody, {}, null, riders)).status).toBe(401)
  })
})
