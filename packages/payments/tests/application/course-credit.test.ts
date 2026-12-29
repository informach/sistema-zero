import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CourseCreditService } from '../../src/application/course-credit/course-credit.service'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import {
  CourseCreditConflictError,
  CourseCreditInUseError,
  CourseCreditNotEligibleError,
  CourseCreditRefundAcknowledgmentRequiredError,
  CourseCreditReleasePendingError,
  CourseCreditSourceBusyError,
} from '../../src/domain/payment/course-credit-claim'
import { PaymentAggregate, type PaymentSnapshot } from '../../src/domain/payment/payment.aggregate'
import { assertRefundMetadataNotSupplied } from '../../src/domain/payment/refund-operation'
import { ValidationError } from '../../src/domain/shared/errors'
import type { Currency } from '../../src/domain/value-objects/money'
import {
  FakePixGateway,
  InMemoryCourseCreditLookup,
  InMemoryPaymentRepository,
  InMemorySubscriptionRepository,
  silentLogger,
} from '../fakes/in-memory'

const consumer = 'funnel'
const owner = randomUUID()

function snapshot(over: Partial<PaymentSnapshot> = {}): PaymentSnapshot {
  const now = new Date('2026-12-04T12:00:00.000Z')
  return {
    id: randomUUID(),
    version: 1,
    cycleAccess: null,
    periodConfirmation: null,
    priorFailureReason: null,
    priorFailedAt: null,
    consumerId: consumer,
    amountInCents: 19700n,
    currency: 'BRL' as Currency,
    methodType: 'PIX',
    card: null,
    status: 'PAID',
    provider: 'EFI',
    idempotencyKey: `curso-${randomUUID()}`,
    providerPaymentId: 'prov-1',
    txid: `txid${randomUUID().replaceAll('-', '')}`.slice(0, 35),
    pixQrCode: { copiaECola: 'x' },
    boleto: null,
    boletoRequest: null,
    customer: null,
    description: null,
    metadata: { accountUserId: owner },
    failureReason: null,
    subscriptionId: null,
    createdAt: now,
    updatedAt: now,
    paidAt: now,
    expiresAt: null,
    ...over,
  }
}

async function setup(over: Partial<PaymentSnapshot> = {}) {
  const repo = new InMemoryPaymentRepository()
  const subscriptions = new InMemorySubscriptionRepository()
  let now = new Date('2026-12-04T12:00:00.000Z')
  const service = new CourseCreditService(
    repo,
    new InMemoryCourseCreditLookup(repo),
    subscriptions,
    () => now,
  )
  const source = snapshot(over)
  await repo.save(PaymentAggregate.restore(source))
  const command = {
    operationId: randomUUID(),
    orderId: randomUUID(),
    familyId: randomUUID(),
    sourcePaymentId: source.id,
    buyerAccountId: owner,
    amountCents: 19700,
  }
  return {
    repo,
    subscriptions,
    service,
    source,
    command,
    advance(ms: number) {
      now = new Date(now.getTime() + ms)
    },
  }
}

async function failure(promise: Promise<unknown>) {
  return promise.then(
    () => null,
    (error: unknown) => error,
  )
}

async function charge(
  repo: InMemoryPaymentRepository,
  orderId: string,
  chargeId: string,
  key: string,
  status: PaymentSnapshot['status'],
) {
  const target = snapshot({
    idempotencyKey: key,
    status,
    amountInCents: 10000n,
    paidAt: status === 'PAID' ? new Date() : null,
    metadata: { familyOrderId: orderId, chargeId },
  })
  await repo.save(PaymentAggregate.restore(target))
  return target.id
}

describe('crédito do curso avulso no pagamento do curso (proposta Família)', () => {
  test('devolução parcial incerta ou liquidada impede oferecer e reservar crédito integral do curso', async () => {
    for (const state of ['EXECUTING', 'UNKNOWN', 'PENDING', 'SUCCEEDED', 'REJECTED'] as const) {
      const f = await setup()
      const payment = await f.repo.findById(f.source.id)
      if (!payment) throw new Error('Fonte ausente.')
      const now = new Date('2026-12-04T12:00:00.000Z')
      const { refund } = payment.requestPartialRefund(
        {
          consumerId: consumer,
          key: 'parcial',
          amountInCents: 1000n,
          reason: 'Devolução de parte do curso.',
        },
        now,
      )
      if (state !== 'EXECUTING') payment.observePartialRefund(refund.executionId, state, state, now)
      await f.repo.save(payment)
      expect((await f.repo.findById(f.source.id))?.status).toBe('PAID')
      const facts = await f.service.sources(consumer, {
        accountIds: [owner],
        paymentIds: [f.source.id],
      })
      expect(facts[0]?.refunded).toBe(state !== 'REJECTED')
      if (state === 'REJECTED')
        expect((await f.service.reserve(consumer, f.command)).created).toBe(true)
      else
        expect(await failure(f.service.reserve(consumer, f.command))).toBeInstanceOf(
          CourseCreditNotEligibleError,
        )
    }
  })

  test('repetição da reserva liberada conserva o recibo depois de outra reserva no mesmo curso', async () => {
    const { repo, service, command, source } = await setup()
    const a = await service.reserve(consumer, command)
    const released = await service.release(consumer, a.claim.id)
    const b = await service.reserve(consumer, {
      ...command,
      operationId: randomUUID(),
      orderId: randomUUID(),
    })
    await service.release(consumer, b.claim.id)
    const replay = await service.reserve(consumer, command)
    expect(replay).toEqual({ claim: released, created: false })
    expect((await repo.findById(source.id))?.courseCredit?.id).toBe(b.claim.id)
    expect(await service.release(consumer, a.claim.id)).toEqual(released)
  })
  test('cobrança ausente depois de iniciar nunca prova não execução só pelo tempo', async () => {
    const { repo, service, command, source, advance } = await setup()
    const { claim } = await service.reserve(consumer, command)
    const chargeId = randomUUID()
    await service.start(consumer, claim.id, [{ idempotencyKey: 'late-charge', chargeId }])
    advance(24 * 60 * 60 * 1000)
    expect(await failure(service.release(consumer, claim.id))).toBeInstanceOf(
      CourseCreditReleasePendingError,
    )
    expect((await repo.findById(source.id))?.courseCredit?.state).toBe('EXECUTING')
    expect(
      await failure(
        service.reserve(consumer, { ...command, operationId: randomUUID(), orderId: randomUUID() }),
      ),
    ).toBeInstanceOf(CourseCreditSourceBusyError)
    await charge(repo, command.orderId, chargeId, 'late-charge', 'PAID')
    expect((await service.apply(consumer, claim.id, false)).state).toBe('APPLIED')
  })

  test('cartão recusado de assinatura recuperável mantém o crédito reservado', async () => {
    const { repo, service, command, source } = await setup()
    const { claim } = await service.reserve(consumer, command)
    const chargeId = randomUUID()
    await service.start(consumer, claim.id, [{ idempotencyKey: 'recoverable', chargeId }])
    await repo.save(
      PaymentAggregate.restore(
        snapshot({
          idempotencyKey: 'recoverable',
          status: 'FAILED',
          paidAt: null,
          subscriptionId: randomUUID(),
          methodType: 'CREDIT_CARD',
          card: { brand: 'visa', last4: '4242', installments: 1 },
          providerPaymentId: 'cycle-1',
          metadata: { familyOrderId: command.orderId, chargeId },
        }),
      ),
    )
    expect(await failure(service.release(consumer, claim.id))).toBeInstanceOf(
      CourseCreditReleasePendingError,
    )
    expect((await repo.findById(source.id))?.courseCredit?.state).toBe('EXECUTING')
  })
  test('reserva uma vez, repetição devolve a mesma reserva e outro pedido não leva o mesmo curso', async () => {
    const { service, command } = await setup()
    const first = await service.reserve(consumer, command)
    expect(first.created).toBe(true)
    expect(first.claim).toMatchObject({
      state: 'RESERVED',
      ownerAccountId: owner,
      amountInCents: '19700',
    })
    const again = await service.reserve(consumer, command)
    expect(again).toEqual({ claim: first.claim, created: false })
    expect(
      await failure(
        service.reserve(consumer, { ...command, operationId: randomUUID(), orderId: randomUUID() }),
      ),
    ).toBeInstanceOf(CourseCreditSourceBusyError)
    expect(
      await failure(service.reserve(consumer, { ...command, amountCents: 100 })),
    ).toBeInstanceOf(CourseCreditConflictError)
  })

  test('recusa pagamento sem titular, de assinatura, não pago, de outro consumidor ou valor acima do pago', async () => {
    for (const over of [
      { metadata: {} },
      { subscriptionId: randomUUID() },
      { status: 'PENDING' as const, paidAt: null },
    ]) {
      const { service, command } = await setup(over)
      expect(await failure(service.reserve(consumer, command))).toBeInstanceOf(
        CourseCreditNotEligibleError,
      )
    }
    const other = await setup({ consumerId: 'outro' })
    expect(await failure(other.service.reserve(consumer, other.command))).toBeInstanceOf(
      CourseCreditSourceBusyError,
    )
    const above = await setup()
    expect(
      await failure(above.service.reserve(consumer, { ...above.command, amountCents: 19701 })),
    ).toBeInstanceOf(CourseCreditNotEligibleError)
  })

  test('sem cobrança aplica da reserva; aplicado não volta e o estorno do curso espera', async () => {
    const { repo, service, command, source } = await setup()
    const { claim } = await service.reserve(consumer, command)
    expect(await failure(service.apply(consumer, claim.id, false))).toBeInstanceOf(
      CourseCreditConflictError,
    )
    const applied = await service.apply(consumer, claim.id, true)
    expect(applied).toMatchObject({ state: 'APPLIED', targetPaymentIds: [] })
    expect(await service.apply(consumer, claim.id, true)).toEqual(applied)
    expect(await failure(service.release(consumer, claim.id))).toBeInstanceOf(
      CourseCreditConflictError,
    )
    const refund = new RefundPaymentService(repo, new FakePixGateway(), silentLogger)
    expect(await failure(refund.execute(source.id))).toBeInstanceOf(
      CourseCreditRefundAcknowledgmentRequiredError,
    )
    expect((await repo.findById(source.id))?.status).toBe('PAID')
  })

  test('curso já usado: estorno só com a conferência do pedido ligado, sem cobrança nova', async () => {
    const { repo, service, command, source } = await setup()
    const { claim } = await service.reserve(consumer, command)
    await service.apply(consumer, claim.id, true)
    const refund = new RefundPaymentService(
      repo,
      new FakePixGateway(),
      silentLogger,
      () => new Date('2026-12-05T10:00:00.000Z'),
    )
    const actorId = randomUUID()
    // Ator fora do registro legível é recusado antes de gravar (a linha nunca fica ilegível).
    expect(
      await failure(
        refund.execute(source.id, {
          courseCreditAcknowledgment: {
            claimId: claim.id,
            orderId: command.orderId,
            actorId: 'x'.repeat(201),
          },
        }),
      ),
    ).toBeInstanceOf(ValidationError)
    expect((await repo.findById(source.id))?.courseCreditRefundAcknowledgment).toBeNull()
    // Tela velha (outra reserva ou outro pedido) não estorna nada.
    for (const stale of [
      { claimId: randomUUID(), orderId: command.orderId },
      { claimId: claim.id, orderId: randomUUID() },
    ]) {
      expect(
        await failure(
          refund.execute(source.id, { courseCreditAcknowledgment: { ...stale, actorId } }),
        ),
      ).toBeInstanceOf(CourseCreditConflictError)
      expect((await repo.findById(source.id))?.status).toBe('PAID')
    }
    const view = await refund.execute(source.id, {
      courseCreditAcknowledgment: { claimId: claim.id, orderId: command.orderId, actorId },
    })
    expect(view.status).toBe('REFUNDED')
    const acknowledgment = {
      claimId: claim.id,
      orderId: command.orderId,
      familyId: command.familyId,
      amountInCents: '19700',
      actorId,
      acknowledgedAt: '2026-12-05T10:00:00.000Z',
    }
    expect(view.courseCredit).toEqual({
      id: claim.id,
      orderId: command.orderId,
      familyId: command.familyId,
      buyerAccountId: owner,
      amountInCents: '19700',
      state: 'APPLIED',
      refundAcknowledgment: acknowledgment,
    })
    // O desconto aconteceu: a reserva segue aplicada e o pedido ligado fica para conciliação.
    const after = await repo.findById(source.id)
    expect(after?.courseCredit?.state).toBe('APPLIED')
    expect(after?.courseCreditRefundAcknowledgment).toEqual(acknowledgment)
    expect(after?.refundOperation).toBeTruthy()
    // Repetir depois de estornado não muda nada.
    expect((await refund.execute(source.id)).status).toBe('REFUNDED')
  })

  test('conferência sem crédito aplicado é tela velha', async () => {
    const free = await setup()
    const refund = new RefundPaymentService(free.repo, new FakePixGateway(), silentLogger)
    const ack = { claimId: randomUUID(), orderId: randomUUID(), actorId: randomUUID() }
    expect(
      await failure(refund.execute(free.source.id, { courseCreditAcknowledgment: ack })),
    ).toBeInstanceOf(CourseCreditConflictError)
    const reserved = await setup()
    const { claim } = await reserved.service.reserve(consumer, reserved.command)
    const refund2 = new RefundPaymentService(reserved.repo, new FakePixGateway(), silentLogger)
    expect(
      await failure(
        refund2.execute(reserved.source.id, {
          courseCreditAcknowledgment: {
            ...ack,
            claimId: claim.id,
            orderId: reserved.command.orderId,
          },
        }),
      ),
    ).toBeInstanceOf(CourseCreditConflictError)
    expect((await reserved.repo.findById(reserved.source.id))?.courseCredit?.state).toBe('RESERVED')
  })

  test('com cobrança: inicia com as chaves e aplica só com o pagamento do pedido pago', async () => {
    const { repo, service, command } = await setup()
    const { claim } = await service.reserve(consumer, command)
    const chargeId = randomUUID()
    const key = `pedido-${command.orderId}-base`
    const started = await service.start(consumer, claim.id, [{ idempotencyKey: key, chargeId }])
    expect(started).toMatchObject({
      state: 'EXECUTING',
      targets: [{ idempotencyKey: key, chargeId }],
    })
    expect(await service.start(consumer, claim.id, [{ idempotencyKey: key, chargeId }])).toEqual(
      started,
    )
    expect(await failure(service.apply(consumer, claim.id, false))).toBeInstanceOf(
      CourseCreditConflictError,
    )
    expect(await failure(service.apply(consumer, claim.id, true))).toBeInstanceOf(
      CourseCreditConflictError,
    )
    const paid = await charge(repo, command.orderId, chargeId, key, 'PAID')
    expect(await service.apply(consumer, claim.id, false)).toMatchObject({
      state: 'APPLIED',
      targetPaymentIds: [paid],
    })
  })

  test('cobrança de outro pedido na mesma chave nunca prova nada', async () => {
    const { repo, service, command } = await setup()
    const { claim } = await service.reserve(consumer, command)
    const chargeId = randomUUID()
    await service.start(consumer, claim.id, [{ idempotencyKey: 'chave', chargeId }])
    await charge(repo, randomUUID(), chargeId, 'chave', 'PAID')
    expect(await failure(service.apply(consumer, claim.id, false))).toBeInstanceOf(
      CourseCreditConflictError,
    )
  })

  test('devolver depois de iniciar exige todas as cobranças encerradas sem pagamento', async () => {
    const { repo, service, command, advance } = await setup()
    const { claim } = await service.reserve(consumer, command)
    const [a, b] = [randomUUID(), randomUUID()]
    await service.start(consumer, claim.id, [
      { idempotencyKey: 'a', chargeId: a },
      { idempotencyKey: 'b', chargeId: b },
    ])
    await charge(repo, command.orderId, a, 'a', 'FAILED')
    expect(await failure(service.release(consumer, claim.id))).toBeInstanceOf(
      CourseCreditReleasePendingError,
    )
    advance(120_000)
    expect(await failure(service.release(consumer, claim.id))).toBeInstanceOf(
      CourseCreditReleasePendingError,
    )
    await charge(repo, command.orderId, b, 'b', 'CANCELED')
    expect(await service.release(consumer, claim.id)).toMatchObject({
      state: 'RELEASED',
      releaseReason: 'TARGETS_UNPAID',
    })
    // Devolvido, o curso volta a poder gerar crédito em outro pedido.
    const next = await service.reserve(consumer, {
      ...command,
      operationId: randomUUID(),
      orderId: randomUUID(),
    })
    expect(next.created).toBe(true)
  })

  test('cobrança paga ou ainda pendente impede devolver', async () => {
    for (const status of ['PAID', 'PENDING'] as const) {
      const { repo, service, command, advance } = await setup()
      const { claim } = await service.reserve(consumer, command)
      const chargeId = randomUUID()
      await service.start(consumer, claim.id, [{ idempotencyKey: 'k', chargeId }])
      await charge(repo, command.orderId, chargeId, 'k', status)
      advance(600_000)
      expect(await failure(service.release(consumer, claim.id))).toBeInstanceOf(
        status === 'PAID' ? CourseCreditConflictError : CourseCreditReleasePendingError,
      )
    }
  })

  test('estorno do curso com reserva não usada libera o crédito no mesmo CAS', async () => {
    const { repo, service, command, source } = await setup()
    const { claim } = await service.reserve(consumer, command)
    const refund = new RefundPaymentService(repo, new FakePixGateway(), silentLogger)
    const view = await refund.execute(source.id)
    expect(view.status).toBe('REFUNDED')
    const after = await repo.findById(source.id)
    expect(after?.courseCredit).toMatchObject({
      id: claim.id,
      state: 'RELEASED',
      releaseReason: 'SOURCE_REFUNDED',
    })
    const facts = await service.sources(consumer, {
      accountIds: [owner],
      paymentIds: [source.id],
    })
    expect(facts).toEqual([
      expect.objectContaining({ paymentId: source.id, refunded: true, claim: null }),
    ])
  })

  test('estorno espera enquanto as cobranças do pedido estão em andamento', async () => {
    const { repo, service, command, source } = await setup()
    const { claim } = await service.reserve(consumer, command)
    await service.start(consumer, claim.id, [{ idempotencyKey: 'k', chargeId: randomUUID() }])
    const refund = new RefundPaymentService(repo, new FakePixGateway(), silentLogger)
    expect(await failure(refund.execute(source.id))).toBeInstanceOf(CourseCreditInUseError)
    expect((await repo.findById(source.id))?.status).toBe('PAID')
  })

  test('fatos só de pagamentos do consumidor e das contas pedidas', async () => {
    const { service, source } = await setup()
    expect(
      await service.sources(consumer, { accountIds: [randomUUID()], paymentIds: [source.id] }),
    ).toEqual([])
    expect(
      await service.sources('outro', { accountIds: [owner], paymentIds: [source.id] }),
    ).toEqual([])
    expect(
      await service.sources(consumer, { accountIds: [owner], paymentIds: [source.id] }),
    ).toEqual([
      {
        paymentId: source.id,
        ownerAccountId: owner,
        paidCents: 19700,
        settled: true,
        refunded: false,
        claim: null,
      },
    ])
  })

  test('metadados do crédito do curso são reservados ao sistema na criação', () => {
    for (const key of ['courseCredit', 'courseCreditHistory', 'courseCreditRefundAcknowledgment'])
      expect(() => assertRefundMetadataNotSupplied({ [key]: {} })).toThrow()
  })
})
