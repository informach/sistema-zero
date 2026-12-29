import { describe, expect, test } from 'bun:test'
import {
  FAMILY_CASH_ALLOCATION_KEY,
  FamilyCashAllocationSchema,
} from '@sistemazero/core/commerce/family-refund-attribution'
import { toAdminPaymentView } from '../../src/application/mappers/admin-payment-view'
import { PartialRefundService } from '../../src/application/partial-refund/partial-refund.service'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { PartialRefundConflictError } from '../../src/domain/payment/partial-refund'
import { PaymentAggregate, type PaymentSnapshot } from '../../src/domain/payment/payment.aggregate'
import { assertRefundMetadataNotSupplied } from '../../src/domain/payment/refund-operation'
import type { Currency } from '../../src/domain/value-objects/money'
import { FakePixGateway, InMemoryPaymentRepository, silentLogger } from '../fakes/in-memory'

test('FAM38: caixa por componente, owner real e contexto não podem ser retargetados', async () => {
  const familyId = crypto.randomUUID(),
    orderId = crypto.randomUUID(),
    chargeId = crypto.randomUUID(),
    baseId = crypto.randomUUID(),
    extraId = crypto.randomUUID()
  const allocation = FamilyCashAllocationSchema.parse({
    version: 1,
    familyId,
    orderId,
    chargeId,
    chargeKind: 'one_time',
    components: [
      { componentId: baseId, offerId: crypto.randomUUID(), role: 'base', cashCents: 319000 },
      { componentId: extraId, offerId: crypto.randomUUID(), role: 'extra', cashCents: 53900 },
    ].sort((a, b) => a.componentId.localeCompare(b.componentId)),
  })
  const ctx = setup({
    consumerId: 'financial-owner',
    metadata: {
      familyId,
      familyOrderId: orderId,
      chargeId,
      [FAMILY_CASH_ALLOCATION_KEY]: JSON.stringify(allocation),
    },
  })
  await ctx.seed()
  const command = {
    paymentId: ctx.id,
    key: 'component-refund',
    amountCents: 26950,
    reason: 'Devolução.',
    attribution: { kind: 'family_component_v1' as const, familyId, orderId, componentId: extraId },
  }
  expect(
    await failure(ctx.service.request('financial-owner', { ...command, attribution: undefined })),
  ).toBeInstanceOf(PartialRefundConflictError)
  expect(
    await failure(ctx.service.request('financial-owner', { ...command, amountCents: 53901 })),
  ).toBeInstanceOf(PartialRefundConflictError)
  expect(
    await failure(
      ctx.service.request('financial-owner', {
        ...command,
        attribution: { ...command.attribution, orderId: crypto.randomUUID() },
      }),
    ),
  ).toBeInstanceOf(PartialRefundConflictError)
  expect(ctx.gateway.refundedPix).toHaveLength(0)
  const accepted = await ctx.service.request('financial-owner', command)
  expect(accepted.refund.state).toBe('succeeded')
  expect((await ctx.repo.findById(ctx.id))?.partialRefunds[0]?.attribution).toMatchObject({
    qualification: 'qualified',
    componentId: extraId,
    chargeId,
  })
  expect(
    await failure(
      ctx.service.request('financial-owner', {
        ...command,
        attribution: { ...command.attribution, componentId: baseId },
      }),
    ),
  ).toBeInstanceOf(PartialRefundConflictError)
  expect(ctx.gateway.refundedPix).toHaveLength(1)
  const stored = await ctx.repo.findById(ctx.id)
  if (!stored) throw new Error('Missing source')
  expect(() =>
    PaymentAggregate.restore({
      ...stored.toSnapshot(),
      metadata: {
        ...stored.metadata,
        chargeId: crypto.randomUUID(),
      },
    }),
  ).toThrow(PartialRefundConflictError)
})

// Proposta Família, "Perfis extras e devolução por componente": a saída antecipada devolve a
// parte não usada de cada componente; um pagamento do pedido pode levar vários componentes.
function snapshot(over: Partial<PaymentSnapshot> = {}): PaymentSnapshot {
  const now = new Date('2026-12-04T12:00:00.000Z')
  return {
    id: crypto.randomUUID(),
    version: 1,
    cycleAccess: null,
    periodConfirmation: null,
    priorFailureReason: null,
    priorFailedAt: null,
    consumerId: 'funnel',
    amountInCents: 372_900n,
    currency: 'BRL' as Currency,
    methodType: 'PIX',
    card: null,
    status: 'PAID',
    provider: 'EFI',
    idempotencyKey: `idem-${crypto.randomUUID()}`,
    providerPaymentId: 'prov-1',
    txid: 'txidfamilia01',
    pixQrCode: { copiaECola: 'x' },
    boleto: null,
    boletoRequest: null,
    customer: null,
    description: null,
    metadata: {},
    failureReason: null,
    subscriptionId: null,
    createdAt: now,
    updatedAt: now,
    paidAt: now,
    expiresAt: null,
    ...over,
  }
}

test('FAM38: parcial liquidada gera evento dedicado, sem fingir estorno integral', () => {
  const payment = PaymentAggregate.restore(snapshot())
  const { refund } = payment.requestPartialRefund(
    {
      consumerId: payment.consumerId,
      key: 'fam38-event',
      amountInCents: 1000n,
      reason: 'Parte do componente.',
    },
    new Date('2026-12-04T12:00:00.000Z'),
  )
  payment.observePartialRefund(
    refund.executionId,
    'SUCCEEDED',
    'DEVOLVIDO',
    new Date('2026-12-04T12:01:00.000Z'),
  )
  const events = payment.events.map((event) => event.eventName)
  expect(events).toEqual([
    'payment.partial_refund_updated',
    'payment.partial_refund_updated',
    'payment.partially_refunded',
  ])
  expect(payment.status).toBe('PAID')
  expect(
    payment.observePartialRefund(refund.executionId, 'SUCCEEDED', 'DEVOLVIDO', new Date()),
  ).toBe(false)
  expect(payment.events).toHaveLength(3)
})

function setup(over: Partial<PaymentSnapshot> = {}) {
  const repo = new InMemoryPaymentRepository()
  const gateway = new FakePixGateway()
  const service = new PartialRefundService(repo, gateway, silentLogger)
  const snap = snapshot(over)
  return {
    repo,
    gateway,
    service,
    id: snap.id,
    seed: () => repo.save(PaymentAggregate.restore(snap)),
  }
}

const failure = (promise: Promise<unknown>) =>
  promise.then(
    () => null,
    (error: unknown) => error,
  )
const message = async (promise: Promise<unknown>) => {
  const error = await failure(promise)
  return error instanceof Error ? error.message : null
}

describe('devolução parcial por componente (Pix)', () => {
  test('duas chamadas com a mesma chave e valores diferentes não recebem o mesmo aceite', async () => {
    const ctx = setup()
    await ctx.seed()
    const save = ctx.repo.save.bind(ctx.repo)
    let contenders = 0
    let release!: () => void
    const ready = new Promise<void>((resolve) => {
      release = resolve
    })
    ctx.repo.save = async (payment) => {
      if (payment.version === 1 && payment.partialRefunds[0]?.key === 'same-key') {
        if (++contenders === 2) release()
        await ready
      }
      return save(payment)
    }
    const results = await Promise.allSettled(
      [1000, 2000].map((amountCents) =>
        ctx.service.request('funnel', {
          paymentId: ctx.id,
          key: 'same-key',
          amountCents,
          reason: 'R.',
        }),
      ),
    )
    expect(results.filter((result) => result.status === 'fulfilled')).toHaveLength(1)
    const refused = results.find((result) => result.status === 'rejected')
    expect(refused?.status === 'rejected' ? refused.reason : null).toBeInstanceOf(
      PartialRefundConflictError,
    )
    expect(ctx.gateway.refundedPix).toHaveLength(1)
  })

  test('cada componente devolve a sua parte, com a liquidação confirmada pelo id da devolução', async () => {
    const ctx = setup()
    await ctx.seed()
    // O exemplo da proposta: a criança extra devolve R$ 132,91.
    const extra = await ctx.service.request('funnel', {
      paymentId: ctx.id,
      key: 'saida:extra-1',
      amountCents: 13_291,
      reason: 'Extra anual: 90 de 180 dias não usados.',
    })
    expect(extra.refund).toMatchObject({ amountCents: 13_291, state: 'succeeded' })
    expect(extra.refundedCents).toBe(13_291)
    // Repetir a mesma chave consulta; não devolve de novo.
    expect(
      await ctx.service.request('funnel', {
        paymentId: ctx.id,
        key: 'saida:extra-1',
        amountCents: 13_291,
        reason: 'Extra anual: 90 de 180 dias não usados.',
      }),
    ).toEqual(extra)
    expect(ctx.gateway.refundedPix).toHaveLength(1)
    // Outra chave, outro componente do mesmo pagamento.
    const base = await ctx.service.request('funnel', {
      paymentId: ctx.id,
      key: 'saida:base',
      amountCents: 150_000,
      reason: 'Base anual: dias não usados.',
    })
    expect(base.refundedCents).toBe(163_291)
    expect(ctx.gateway.refundedPix.map((item) => item.amountInCents)).toEqual([13_291n, 150_000n])
    const payment = await ctx.repo.findById(ctx.id)
    expect(payment?.status).toBe('PAID')
    expect(new Set(payment?.partialRefunds.map((item) => item.providerRefundId)).size).toBe(2)
    // Cada liquidação provada vira UM evento, com o total devolvido até ali (bônus e nota fiscal
    // se ajustam por ele); repetir a mesma chave não emite de novo.
    const events = ctx.repo.outbox.filter((item) => item.eventName === 'payment.partially_refunded')
    const [first, second] = payment?.partialRefunds ?? []
    expect(events.map((item) => item.payload)).toEqual([
      {
        paymentId: ctx.id,
        consumerId: 'funnel',
        partialRefundId: first?.id,
        amountInCents: '13291',
        settledRefundedInCents: '13291',
        paidAmountInCents: '372900',
        completedAt: first?.completedAt,
      },
      {
        paymentId: ctx.id,
        consumerId: 'funnel',
        partialRefundId: second?.id,
        amountInCents: '150000',
        settledRefundedInCents: '163291',
        paidAmountInCents: '372900',
        completedAt: second?.completedAt,
      },
    ])
    expect(toAdminPaymentView(payment as PaymentAggregate).partialRefundedAmountInCents).toBe(
      '163291',
    )
  })

  test('a soma nunca passa do pago, a mesma chave não muda de valor e o estorno integral para', async () => {
    const ctx = setup({ amountInCents: 10_000n })
    await ctx.seed()
    await ctx.service.request('funnel', {
      paymentId: ctx.id,
      key: 'a',
      amountCents: 6_000,
      reason: 'Parte A.',
    })
    expect(
      await message(
        ctx.service.request('funnel', {
          paymentId: ctx.id,
          key: 'a',
          amountCents: 5_000,
          reason: 'Parte A.',
        }),
      ),
    ).toBe('Esta devolução já foi pedida com outro valor.')
    expect(
      await message(
        ctx.service.request('funnel', {
          paymentId: ctx.id,
          key: 'b',
          amountCents: 4_001,
          reason: 'Parte B.',
        }),
      ),
    ).toBe('A devolução passa do que resta deste pagamento.')
    // Depois de devolver por componente, o estorno integral devolveria de novo o que já saiu.
    expect(
      await message(new RefundPaymentService(ctx.repo, ctx.gateway, silentLogger).execute(ctx.id)),
    ).toBe(
      'Este pagamento já teve devolução por componente; continue pela devolução por componente.',
    )
    expect(ctx.gateway.refundedPix).toHaveLength(1)
  })

  test('resposta perdida fica em conciliação e nunca reenvia; a consulta conclui depois', async () => {
    const ctx = setup()
    await ctx.seed()
    ctx.gateway.failRefund = true
    const lost = failure(
      ctx.service.request('funnel', {
        paymentId: ctx.id,
        key: 'k',
        amountCents: 1_000,
        reason: 'R.',
      }),
    )
    expect(await lost).toBeInstanceOf(Error)
    const stored = (await ctx.repo.findById(ctx.id))?.partialRefunds[0]
    expect(stored?.state).toBe('UNKNOWN')
    // Sem prova de liquidação não há evento: nada se ajusta pelo que pode não ter saído.
    expect(ctx.repo.outbox.some((item) => item.eventName === 'payment.partially_refunded')).toBe(
      false,
    )
    // Outra devolução espera a primeira terminar.
    ctx.gateway.failRefund = false
    expect(
      await message(
        ctx.service.request('funnel', {
          paymentId: ctx.id,
          key: 'k2',
          amountCents: 1_000,
          reason: 'R.',
        }),
      ),
    ).toBe('Outra devolução deste pagamento ainda não terminou. Tente de novo em instantes.')
    // O provedor tinha recebido o pedido: a consulta pelo id conclui, sem novo PUT.
    if (!stored) throw new Error('Devolução não gravada.')
    ctx.gateway.observePixRefund(stored.txid, {
      providerRefundId: stored.providerRefundId,
      status: 'DEVOLVIDO',
      amountInCents: 1_000n,
    })
    const again = await ctx.service.request('funnel', {
      paymentId: ctx.id,
      key: 'k',
      amountCents: 1_000,
      reason: 'R.',
    })
    expect(again.refund.state).toBe('succeeded')
    expect(ctx.gateway.refundedPix).toHaveLength(0)
    expect(
      ctx.repo.outbox.filter((item) => item.eventName === 'payment.partially_refunded'),
    ).toHaveLength(1)
  })

  test('cartão, outro consumidor e pagamento não pago são recusados sem efeito', async () => {
    const card = setup({
      methodType: 'CREDIT_CARD',
      card: { token: 'tok', brand: 'visa', last4: '4242', installments: 1 },
      pixQrCode: null,
      txid: null,
      providerPaymentId: 'charge-1',
    })
    await card.seed()
    const command = { paymentId: card.id, key: 'k', amountCents: 100, reason: 'R.' }
    expect(await message(card.service.request('funnel', command))).toBe(
      'A devolução parcial no cartão ainda não tem prova do valor devolvido pela operadora; trate com a equipe financeira.',
    )
    const other = setup()
    await other.seed()
    expect(
      await failure(other.service.request('outro', { ...command, paymentId: other.id })),
    ).toBeInstanceOf(Error)
    const pending = setup({ status: 'PENDING', paidAt: null })
    await pending.seed()
    expect(
      await message(pending.service.request('funnel', { ...command, paymentId: pending.id })),
    ).toBe('Só um pagamento pago recebe devolução parcial.')
    expect([card, other, pending].every((item) => item.gateway.refundedPix.length === 0)).toBe(true)
  })

  test('a chave reservada não vem de fora e o registro gravado é conferido na leitura', () => {
    expect(() => assertRefundMetadataNotSupplied({ partialRefunds: [] })).toThrow()
    const snap = snapshot({
      metadata: {
        partialRefunds: [
          {
            id: crypto.randomUUID(),
            key: 'k',
            consumerId: 'funnel',
            paymentId: crypto.randomUUID(),
            txid: 'txidfamilia01',
            amountInCents: '100',
            reason: 'R.',
            state: 'SUCCEEDED',
            requestedAt: '2026-12-04T12:00:00.000Z',
            executionId: crypto.randomUUID(),
            startedAt: '2026-12-04T12:00:00.000Z',
            observedAt: '2026-12-04T12:00:01.000Z',
            completedAt: '2026-12-04T12:00:01.000Z',
            providerRefundId: 'abc123',
            providerStatus: 'DEVOLVIDO',
          },
        ],
      },
    })
    // Devolução de outro pagamento não é aceita como deste.
    expect(() => PaymentAggregate.restore(snap)).toThrow(
      'Fonte financeira da devolução parcial foi alterada',
    )
  })
})
