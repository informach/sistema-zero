import { describe, expect, test } from 'bun:test'
import { toAdminPaymentView } from '../../src/application/mappers/admin-payment-view'
import { toPaymentView } from '../../src/application/mappers/payment-view'
import { RefundPaymentService } from '../../src/application/refund-payment/refund-payment.service'
import { PaymentAggregate, type PaymentSnapshot } from '../../src/domain/payment/payment.aggregate'
import type { RefundObservation, RefundResult } from '../../src/domain/ports/payment-gateway.port'
import { IdempotencyKey } from '../../src/domain/value-objects/idempotency-key'
import { Money } from '../../src/domain/value-objects/money'
import { PaymentMethod } from '../../src/domain/value-objects/payment-method'
import { RefundReconciliationWorker } from '../../src/infrastructure/workers/refund-reconciliation-worker'
import { FakePixGateway, InMemoryPaymentRepository, silentLogger } from '../fakes/in-memory'

function gate() {
  let release = () => {}
  const reached = new Promise<void>((resolve) => {
    release = resolve
  })
  return { reached, release: () => release() }
}

async function paidCard(repo: InMemoryPaymentRepository) {
  const now = new Date('2026-11-29T15:00:00.000Z')
  const snapshot: PaymentSnapshot = {
    id: crypto.randomUUID(),
    version: 1,
    cycleAccess: null,
    periodConfirmation: null,
    priorFailureReason: null,
    priorFailedAt: null,
    consumerId: 'funnel',
    amountInCents: 1000n,
    currency: 'BRL',
    methodType: 'CREDIT_CARD',
    card: { token: 'tok', brand: 'visa', last4: '4242', installments: 1 },
    status: 'PAID',
    provider: 'EFI',
    idempotencyKey: crypto.randomUUID(),
    providerPaymentId: 'charge-review009',
    txid: null,
    pixQrCode: null,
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
  }
  await repo.save(PaymentAggregate.restore(snapshot))
  return snapshot.id
}

describe('review009: exclusividade e confirmação do estorno integral', () => {
  for (const mismatch of ['identity', 'amount']) {
    test(`review009: prova de ${mismatch} divergente mantém reserva e não publica devolução`, async () => {
      class MismatchedGateway extends FakePixGateway {
        override async getCardRefund(id: string): Promise<RefundObservation> {
          return {
            providerRefundId: mismatch === 'identity' ? 'other-charge' : id,
            amountInCents: mismatch === 'amount' ? 999n : 1000n,
            status: 'REFUNDED',
          }
        }
      }
      const repo = new InMemoryPaymentRepository()
      const id = await paidCard(repo)
      const gateway = new MismatchedGateway()
      const service = new RefundPaymentService(repo, gateway, silentLogger)
      expect((await service.execute(id)).status).toBe('PAID')
      await service.execute(id)
      expect((await repo.findById(id))?.refundOperation?.state).toBe('UNKNOWN')
      expect(gateway.refundedCard).toHaveLength(1)
      expect(repo.outbox.filter((event) => event.eventName === 'payment.refunded')).toHaveLength(0)
    })
  }
  test('review009: commit anterior ao POST já contém execução; crash conserva identidade e não cria READY órfão', async () => {
    class CommittedStartCrashRepository extends InMemoryPaymentRepository {
      crash = true
      override async save(payment: PaymentAggregate): Promise<void> {
        await super.save(payment)
        if (this.crash && payment.refundOperation?.state === 'EXECUTING') {
          this.crash = false
          throw new Error('Crash após commit da execução, antes do POST.')
        }
      }
    }
    const repo = new CommittedStartCrashRepository()
    const id = await paidCard(repo)
    const gateway = new FakePixGateway()
    let now = new Date('2026-11-29T15:00:00.000Z')
    const service = new RefundPaymentService(repo, gateway, silentLogger, () => now)
    await expect(service.execute(id)).rejects.toThrow('Crash')
    const reserved = (await repo.findById(id))?.refundOperation
    expect(reserved?.state).toBe('EXECUTING')
    expect(reserved?.executionId).toBeTruthy()
    await service.execute(id)
    now = new Date('2026-11-29T15:05:00.000Z')
    await service.reconcile(id)
    await service.execute(id)
    expect((await repo.findById(id))?.refundOperation).toMatchObject({
      id: reserved?.id,
      state: 'UNKNOWN',
    })
    expect(gateway.refundedCard).toHaveLength(0)
  })

  test('review009: worker conserva timeout sem prova integral e DTO público omite JSON reservado', async () => {
    class AcceptedLostResponseGateway extends FakePixGateway {
      override async refundCardCharge(id: string, amount: Money): Promise<RefundResult> {
        await super.refundCardCharge(id, amount)
        throw new Error('Resposta perdida após aceite.')
      }
    }
    const repo = new InMemoryPaymentRepository()
    const id = await paidCard(repo)
    const gateway = new AcceptedLostResponseGateway()
    const service = new RefundPaymentService(repo, gateway, silentLogger)
    await expect(service.execute(id)).rejects.toMatchObject({ code: 'REFUND_IN_PROGRESS' })
    const worker = new RefundReconciliationWorker(repo, service, silentLogger, {
      intervalMs: 1000,
      batchSize: 10,
      staleAfterMs: 0,
    })
    await worker.tick()
    await worker.tick()
    const payment = await repo.findById(id)
    if (!payment) throw new Error('Pagamento da reprodução deve existir.')
    expect(toAdminPaymentView(payment).refundOperation?.state).toBe('UNKNOWN')
    expect(toPaymentView(payment).metadata).not.toHaveProperty('refundOperation')
    expect(toPaymentView(payment).metadata).not.toHaveProperty('refundOperationHistory')
    expect(gateway.refundedCard).toHaveLength(1)
    expect(repo.outbox.filter((event) => event.eventName === 'payment.refunded')).toHaveLength(0)
  })
  test('review009: entrada de metadata não pode fornecer operação ou histórico reservados', () => {
    for (const metadata of [{ refundOperation: null }, { refundOperationHistory: [] }]) {
      expect(() =>
        PaymentAggregate.create({
          consumerId: 'funnel',
          amount: Money.fromCents(1000),
          method: PaymentMethod.pix(),
          idempotencyKey: IdempotencyKey.create(`idem-${crypto.randomUUID()}`),
          metadata,
        }),
      ).toThrow('reservados')
    }
  })

  test('review009: metadata de operação presente mas inválido falha fechado e não envia efeito', async () => {
    class CorruptRepository extends InMemoryPaymentRepository {
      corrupt = false
      override async findById(id: string) {
        const payment = await super.findById(id)
        if (!payment || !this.corrupt) return payment
        return PaymentAggregate.restore({
          ...payment.toSnapshot(),
          metadata: { refundOperation: { state: 'READY' } },
        })
      }
    }
    const repo = new CorruptRepository()
    const id = await paidCard(repo)
    repo.corrupt = true
    const gateway = new FakePixGateway()
    const service = new RefundPaymentService(repo, gateway, silentLogger)
    await expect(service.execute(id)).rejects.toThrow('inválida')
    expect(gateway.refundedCard).toHaveLength(0)
  })

  test('review009: crash depois do aceite antes de gravar resposta retoma por consulta, sem segundo POST', async () => {
    class LostAcknowledgementRepository extends InMemoryPaymentRepository {
      failAcknowledgement = true
      override async save(payment: PaymentAggregate): Promise<void> {
        if (this.failAcknowledgement && payment.refundOperation?.state === 'PENDING') {
          this.failAcknowledgement = false
          throw new Error('Crash antes de gravar a resposta do provedor.')
        }
        await super.save(payment)
      }
    }
    const repo = new LostAcknowledgementRepository()
    const id = await paidCard(repo)
    const gateway = new FakePixGateway()
    let now = new Date('2026-11-29T15:00:00.000Z')
    const service = new RefundPaymentService(repo, gateway, silentLogger, () => now)
    await expect(service.execute(id)).rejects.toThrow('Crash')
    expect((await repo.findById(id))?.refundOperation?.state).toBe('EXECUTING')
    now = new Date('2026-11-29T15:05:00.000Z')
    expect((await service.reconcile(id)).status).toBe('PAID')
    expect((await repo.findById(id))?.refundOperation?.state).toBe('UNKNOWN')
    await service.reconcile(id)
    expect(gateway.refundedCard).toHaveLength(1)
    expect(repo.outbox.filter((event) => event.eventName === 'payment.refunded')).toHaveLength(0)
  })
  test('review009: segundo pedido depois do claim e durante o efeito não envia outro estorno', async () => {
    const entered = gate()
    const finish = gate()
    class HeldRefundGateway extends FakePixGateway {
      calls = 0
      override async refundCardCharge(
        providerPaymentId: string,
        _amount: Money,
      ): Promise<RefundResult> {
        this.calls++
        if (this.calls === 1) {
          entered.release()
          await finish.reached
        }
        return { providerRefundId: providerPaymentId, status: 'refunded' }
      }
    }
    const repo = new InMemoryPaymentRepository()
    const gateway = new HeldRefundGateway()
    const service = new RefundPaymentService(repo, gateway, silentLogger)
    const id = await paidCard(repo)
    const first = service.execute(id).then(
      (value) => ({ value }),
      (error: unknown) => ({ error }),
    )
    await entered.reached
    try {
      // A segunda leitura ocorre depois do claim de A, não sobre a versão antiga.
      await service.execute(id).catch(() => null)
    } finally {
      finish.release()
    }
    await first
    expect(gateway.calls).toBe(1)
  })

  test('review009: timeout depois do aceite conserva operação e não reenvia POST de cartão', async () => {
    class AcceptedTimeoutGateway extends FakePixGateway {
      calls = 0
      override async refundCardCharge(_id: string, _amount: Money): Promise<RefundResult> {
        this.calls++
        throw new Error('Resposta perdida depois de o provedor aceitar o estorno.')
      }
    }
    const repo = new InMemoryPaymentRepository()
    const gateway = new AcceptedTimeoutGateway()
    const service = new RefundPaymentService(repo, gateway, silentLogger)
    const id = await paidCard(repo)
    await service.execute(id).catch(() => null)
    await service.execute(id).catch(() => null)
    expect(gateway.calls).toBe(1)
    expect(repo.outbox.filter((event) => event.eventName === 'payment.refunded')).toHaveLength(0)
  })

  test('review009: PROCESSING não é confirmação e não publica payment.refunded', async () => {
    class ProcessingGateway extends FakePixGateway {
      override async refundCardCharge(id: string, _amount: Money): Promise<RefundResult> {
        return { providerRefundId: id, status: 'PROCESSING' }
      }
    }
    const repo = new InMemoryPaymentRepository()
    const gateway = new ProcessingGateway()
    const service = new RefundPaymentService(repo, gateway, silentLogger)
    const id = await paidCard(repo)
    await service.execute(id).catch(() => null)
    expect((await repo.findById(id))?.status).not.toBe('REFUNDED')
    expect(repo.outbox.filter((event) => event.eventName === 'payment.refunded')).toHaveLength(0)
  })
})
