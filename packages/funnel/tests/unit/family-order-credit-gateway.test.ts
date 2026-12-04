import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type {
  CourseCreditReceipt,
  CourseCreditReserveCommand,
} from '@sistemazero/core/family-commerce'
import { createGatewayClient } from '../../src/lib/gateway-client'
import {
  gatewayCourseCreditFacts,
  gatewayCredits,
} from '../../src/server/family-order/gateway-adapters'
import { OrderDependencyUnavailableError } from '../../src/server/family-order/ports'

const command: CourseCreditReserveCommand = {
  operationId: randomUUID(),
  orderId: randomUUID(),
  familyId: randomUUID(),
  sourcePaymentId: randomUUID(),
  buyerAccountId: randomUUID(),
  amountCents: 5000,
}
function receipt(state: 'reserved' | 'executing' | 'applied' = 'reserved'): CourseCreditReceipt {
  const { buyerAccountId, ...rest } = command
  return {
    claim: {
      ...rest,
      buyerAccountId,
      ownerAccountId: buyerAccountId,
      id: randomUUID(),
      state,
      releaseReason: null,
      createdAt: '2026-12-02T12:00:00.000Z',
      updatedAt: '2026-12-02T12:00:00.000Z',
    },
  }
}
type Call = { url: string; body: unknown }
function adapter(status: number, body: unknown, calls: Call[] = []) {
  const fetchImpl: typeof fetch = Object.assign(
    async (target: string | URL | Request, init?: RequestInit) => {
      calls.push({ url: String(target), body: init?.body ? JSON.parse(String(init.body)) : null })
      return Response.json(body, { status })
    },
    { preconnect() {} },
  )
  const gateway = createGatewayClient({
    baseUrl: 'http://payments.test',
    consumerId: 'funnel',
    hmacSecret: 'segredo-de-teste',
    fetchImpl,
  })
  return { credits: gatewayCredits(gateway), facts: gatewayCourseCreditFacts(gateway) }
}
async function errorOf(work: Promise<unknown>) {
  return work.then(
    () => null,
    (error: unknown) => error,
  )
}

describe('crédito do curso: o adaptador do Payments', () => {
  for (const status of [400, 401, 403, 404, 409, 422, 429, 500, 503])
    test(`HTTP${status} genérico conserva resultado incerto`, async () => {
      const { credits } = adapter(status, {
        error: { code: 'UNEXPECTED_ERROR', message: 'Falha transitória.' },
      })
      for (const work of [
        credits.reserve(command),
        credits.start(randomUUID(), [{ idempotencyKey: 'k', chargeId: randomUUID() }]),
        credits.apply(randomUUID(), false),
        credits.release(randomUUID()),
      ])
        expect(await errorOf(work)).toBeInstanceOf(OrderDependencyUnavailableError)
    })

  for (const code of [
    'COURSE_CREDIT_NOT_ELIGIBLE',
    'COURSE_CREDIT_SOURCE_BUSY',
    'COURSE_CREDIT_FAMILY_TAKEN',
  ])
    test(`${code} prova a recusa da origem só com 409/422`, async () => {
      for (const status of [409, 422])
        expect(
          await errorOf(
            adapter(status, { error: { code, message: 'Recusa.' } }).credits.reserve(command),
          ),
        ).toMatchObject({ reason: 'not_available' })
      expect(
        await errorOf(adapter(503, { error: { code } }).credits.reserve(command)),
      ).toBeInstanceOf(OrderDependencyUnavailableError)
    })

  test('conflito e reserva não encontrada pedem revisão; devolução pendente é indisponibilidade', async () => {
    expect(
      await errorOf(
        adapter(409, { error: { code: 'COURSE_CREDIT_CONFLICT' } }).credits.apply(
          randomUUID(),
          true,
        ),
      ),
    ).toMatchObject({ reason: 'conflict' })
    expect(
      await errorOf(
        adapter(404, { error: { code: 'COURSE_CREDIT_NOT_FOUND' } }).credits.release(randomUUID()),
      ),
    ).toMatchObject({ reason: 'conflict' })
    expect(
      await errorOf(
        adapter(503, { error: { code: 'COURSE_CREDIT_RELEASE_PENDING' } }).credits.release(
          randomUUID(),
        ),
      ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
  })

  for (const field of [
    'operationId',
    'orderId',
    'familyId',
    'sourcePaymentId',
    'buyerAccountId',
    'amountCents',
  ] as const)
    test(`reserva com ${field} divergente não pertence ao pedido`, async () => {
      const value = receipt()
      const changed = {
        claim: { ...value.claim, [field]: field === 'amountCents' ? 1 : randomUUID() },
      }
      expect(await errorOf(adapter(201, changed).credits.reserve(command))).toBeInstanceOf(
        OrderDependencyUnavailableError,
      )
    })

  test('recibo de outra reserva não confirma start, apply ou release', async () => {
    const { credits } = adapter(200, receipt('executing'))
    expect(
      await errorOf(credits.start(randomUUID(), [{ idempotencyKey: 'k', chargeId: randomUUID() }])),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
    expect(await errorOf(credits.apply(randomUUID(), false))).toBeInstanceOf(
      OrderDependencyUnavailableError,
    )
    expect(await errorOf(credits.release(randomUUID()))).toBeInstanceOf(
      OrderDependencyUnavailableError,
    )
  })

  test('recibo legítimo: caminhos e corpos do contrato', async () => {
    const value = receipt()
    const calls: Call[] = []
    expect(await adapter(201, value, calls).credits.reserve(command)).toEqual(value)
    const id = value.claim.id
    const targets = [{ idempotencyKey: 'funil-1', chargeId: randomUUID() }]
    await adapter(200, receipt(), calls)
      .credits.start(id, targets)
      .catch(() => null)
    const applied = { claim: { ...value.claim, state: 'applied' as const } }
    expect(await adapter(200, applied, calls).credits.apply(id, true)).toEqual(applied)
    expect(calls.map((call) => new URL(call.url).pathname)).toEqual([
      '/payments/course-credits',
      `/payments/course-credits/${id}/start`,
      `/payments/course-credits/${id}/apply`,
    ])
    expect(calls[0]?.body).toEqual(command)
    expect(calls[1]?.body).toEqual({ targets })
    expect(calls[2]?.body).toEqual({ zeroCharge: true })
  })
})

describe('crédito do curso: os fatos do Members e do Payments', () => {
  const owner = randomUUID()
  const paymentId = randomUUID()
  test('curso de outra conta na resposta do Members é indisponibilidade', async () => {
    const course = {
      paymentId,
      accountId: randomUUID(),
      offerId: null,
      offerSlug: 'curso',
      name: 'Curso',
      accessEndsAt: null,
    }
    const asOf = '2026-12-02T12:00:00.000Z'
    expect(
      await errorOf(adapter(200, { asOf, courses: [course] }).facts.purchases([owner])),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
    expect(
      await adapter(200, { asOf, courses: [{ ...course, accountId: owner }] }).facts.purchases([
        owner,
      ]),
    ).toEqual([{ paymentId, accountId: owner, name: 'Curso', accessEndsAt: null }])
  })
  test('pagamento ou titular fora do pedido na resposta do Payments é indisponibilidade', async () => {
    const source = {
      paymentId: randomUUID(),
      ownerAccountId: owner,
      paidCents: 19700,
      settled: true,
      refunded: false,
      claim: null,
    }
    expect(
      await errorOf(adapter(200, { sources: [source] }).facts.sources([owner], [paymentId])),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
    expect(
      await errorOf(
        adapter(200, {
          sources: [{ ...source, paymentId, ownerAccountId: randomUUID() }],
        }).facts.sources([owner], [paymentId]),
      ),
    ).toBeInstanceOf(OrderDependencyUnavailableError)
    expect(
      await adapter(200, { sources: [{ ...source, paymentId }] }).facts.sources(
        [owner],
        [paymentId],
      ),
    ).toEqual([{ ...source, paymentId }])
  })
})
