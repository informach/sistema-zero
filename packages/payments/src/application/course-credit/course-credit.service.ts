import type {
  CourseCreditClaimView,
  CourseCreditReserveCommand,
  CourseCreditSourceFact,
  CourseCreditSourcesRequest,
  CourseCreditTargetInput,
} from '@sistemazero/core/family-commerce'
import {
  type CourseCreditClaim,
  CourseCreditConflictError,
  CourseCreditFamilyTakenError,
  CourseCreditNotFoundError,
  CourseCreditReleasePendingError,
  CourseCreditSourceBusyError,
} from '../../domain/payment/course-credit-claim'
import { partialRefundCommittedCents } from '../../domain/payment/partial-refund'
import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import type { CourseCreditLookup } from '../../domain/ports/course-credit-lookup.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'

const UNPAID = new Set(['FAILED', 'EXPIRED', 'CANCELED'])

export function toCourseCreditView(claim: CourseCreditClaim): CourseCreditClaimView {
  return {
    id: claim.id,
    operationId: claim.operationId,
    orderId: claim.orderId,
    familyId: claim.familyId,
    sourcePaymentId: claim.sourcePaymentId,
    ownerAccountId: claim.ownerAccountId,
    buyerAccountId: claim.buyerAccountId,
    amountCents: Number(claim.amountInCents),
    state:
      claim.state === 'RESERVED'
        ? 'reserved'
        : claim.state === 'EXECUTING'
          ? 'executing'
          : claim.state === 'APPLIED'
            ? 'applied'
            : 'released',
    releaseReason: claim.releaseReason,
    createdAt: claim.createdAt,
    updatedAt: claim.observedAt ?? claim.startedAt ?? claim.createdAt,
  }
}

/**
 * Crédito do curso avulso (proposta Família). Reservar, iniciar, aplicar e devolver são
 * idempotentes; todas as mudanças vão pelo CAS do pagamento do curso. A unicidade por operação e
 * por família é do banco. As chaves históricas são projetadas na mesma TX, sem copiar o estado.
 */
export class CourseCreditService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly lookup: CourseCreditLookup,
    private readonly subscriptions: SubscriptionRepository,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  /** Fatos do Payments para a regra do crédito: só pagamentos do próprio consumidor e das contas. */
  async sources(
    consumerId: string,
    request: CourseCreditSourcesRequest,
  ): Promise<CourseCreditSourceFact[]> {
    const accounts = new Set(request.accountIds)
    const facts: CourseCreditSourceFact[] = []
    for (const paymentId of request.paymentIds) {
      const payment = await this.payments.findById(paymentId)
      const owner = payment?.metadata.accountUserId
      if (
        !payment ||
        payment.consumerId !== consumerId ||
        payment.subscriptionId !== null ||
        typeof owner !== 'string' ||
        !accounts.has(owner) ||
        payment.amount.amountInCents > BigInt(Number.MAX_SAFE_INTEGER)
      )
        continue
      const claim = payment.courseCredit
      const refund = payment.refundOperation
      facts.push({
        paymentId: payment.id,
        ownerAccountId: owner,
        paidCents: Number(payment.amount.amountInCents),
        settled: payment.status === 'PAID' || payment.status === 'REFUNDED',
        refunded:
          payment.status === 'REFUNDED' ||
          (!!refund && refund.state !== 'REJECTED') ||
          partialRefundCommittedCents(payment.partialRefunds) > 0n,
        claim: claim && claim.state !== 'RELEASED' ? toCourseCreditView(claim) : null,
      })
    }
    return facts
  }

  async reserve(consumerId: string, command: CourseCreditReserveCommand) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const existing = await this.byOperation(consumerId, command.operationId)
      if (existing) return this.replay(existing, consumerId, command)
      const source = await this.payments.findById(command.sourcePaymentId)
      if (!source || source.consumerId !== consumerId) throw new CourseCreditSourceBusyError()
      const result = source.reserveCourseCredit({ ...command, consumerId }, this.clock())
      if (!result.created) return { claim: result.claim, created: false }
      try {
        await this.payments.save(source)
        return { claim: result.claim, created: true }
      } catch (error) {
        if (error instanceof ConcurrencyConflictError) continue
        const violation = this.lookup.uniqueViolation(error)
        if (violation === 'family') throw new CourseCreditFamilyTakenError()
        if (violation === 'operation') continue
        throw error
      }
    }
    throw new CourseCreditSourceBusyError()
  }

  async start(consumerId: string, claimId: string, targets: readonly CourseCreditTargetInput[]) {
    return this.mutate(consumerId, claimId, (source) =>
      source.startCourseCredit(claimId, targets, this.clock()),
    )
  }

  async apply(consumerId: string, claimId: string, zeroCharge: boolean) {
    return this.mutate(consumerId, claimId, async (source) => {
      const claim = this.current(source, claimId)
      if (claim.state === 'APPLIED' || (zeroCharge && claim.state === 'RESERVED'))
        return source.applyCourseCredit(claimId, { zeroCharge: true }, this.clock())
      if (zeroCharge || claim.state !== 'EXECUTING')
        throw new CourseCreditConflictError(
          'O crédito do curso não pode ser aplicado neste estado.',
        )
      const paid: string[] = []
      for (const target of claim.targets) {
        const payment = await this.targetPayment(claim, target)
        if (payment?.status !== 'PAID')
          throw new CourseCreditConflictError('A cobrança do pedido ainda não foi paga.')
        paid.push(payment.id)
      }
      return source.applyCourseCredit(claimId, { targetPaymentIds: paid }, this.clock())
    })
  }

  async release(consumerId: string, claimId: string) {
    return this.mutate(consumerId, claimId, async (source) => {
      const claim = this.current(source, claimId)
      if (claim.state === 'RELEASED' || claim.state === 'RESERVED')
        return source.releaseCourseCredit(claimId, 'BEFORE_TARGET_EXECUTION', this.clock())
      if (claim.state !== 'EXECUTING')
        throw new CourseCreditConflictError('O crédito do curso já foi usado.')
      for (const target of claim.targets) {
        const payment = await this.targetPayment(claim, target)
        // Ausência local não prova não execução: a chamada ao provedor pode ter sido aceita
        // antes de gravar o pagamento. O tempo não libera crédito que pode financiar o pedido.
        if (!payment || payment.status === 'PENDING') throw new CourseCreditReleasePendingError()
        // Recusa de ciclo de cartão pode ser recuperada no MESMO pagamento/assinatura.
        if (payment.status === 'FAILED' && payment.subscriptionId !== null)
          throw new CourseCreditReleasePendingError()
        if (!UNPAID.has(payment.status))
          throw new CourseCreditConflictError(
            'Uma cobrança do pedido foi paga: confira o pedido antes de devolver o crédito.',
          )
      }
      return source.releaseCourseCredit(claimId, 'TARGETS_UNPAID', this.clock())
    })
  }

  private async replay(
    existing: PaymentAggregate,
    consumerId: string,
    command: CourseCreditReserveCommand,
  ) {
    const claim = existing.courseCreditByOperation(consumerId, command.operationId)
    if (
      !claim ||
      claim.operationId.toLowerCase() !== command.operationId.toLowerCase() ||
      claim.consumerId !== consumerId ||
      claim.sourcePaymentId !== command.sourcePaymentId ||
      claim.orderId !== command.orderId ||
      claim.familyId !== command.familyId ||
      claim.buyerAccountId !== command.buyerAccountId ||
      claim.amountInCents !== String(command.amountCents)
    )
      throw new CourseCreditConflictError('Esta operação já foi usada com outro pedido.')
    return { claim, created: false }
  }

  private async byOperation(consumerId: string, operationId: string) {
    const paymentId = await this.lookup.paymentIdByOperation(consumerId, operationId)
    return paymentId ? this.payments.findById(paymentId) : null
  }

  private current(source: PaymentAggregate, claimId: string): CourseCreditClaim {
    const claim = source.courseCreditById(claimId)
    if (!claim || claim.id !== claimId) throw new CourseCreditNotFoundError()
    return claim
  }

  /**
   * A cobrança do pedido pela chave dele, conferida pelo vínculo gravado no próprio pagamento. A
   * chave de uma assinatura é a da assinatura: o dinheiro é o pagamento da primeira cobrança dela
   * (a da origem de cobrança gravada), que herda o `familyOrderId` e o `chargeId` da assinatura.
   */
  private async targetPayment(
    claim: CourseCreditClaim,
    target: CourseCreditClaim['targets'][number],
  ): Promise<PaymentAggregate | null> {
    const payment =
      (await this.payments.findByIdempotencyKey(claim.consumerId, target.idempotencyKey)) ??
      (await this.firstSubscriptionPayment(claim, target))
    if (!payment) return null
    if (
      payment.id === claim.sourcePaymentId ||
      payment.metadata.familyOrderId !== claim.orderId ||
      payment.metadata.chargeId !== target.chargeId
    )
      throw new CourseCreditConflictError('A cobrança informada não é deste pedido.')
    return payment
  }

  private async firstSubscriptionPayment(
    claim: CourseCreditClaim,
    target: CourseCreditClaim['targets'][number],
  ): Promise<PaymentAggregate | null> {
    const subscription = await this.subscriptions.findByIdempotencyKey(
      claim.consumerId,
      target.idempotencyKey,
    )
    if (!subscription) return null
    if (
      subscription.metadata.familyOrderId !== claim.orderId ||
      subscription.metadata.chargeId !== target.chargeId
    )
      throw new CourseCreditConflictError('A cobrança informada não é deste pedido.')
    const chargeId = subscription.billingOrigin?.identity.chargeId
    if (!chargeId) return null
    const payment = await this.payments.findByIdempotencyKey(
      claim.consumerId,
      `sub:${subscription.id}:charge:${chargeId}`,
    )
    if (payment && payment.subscriptionId !== subscription.id)
      throw new CourseCreditConflictError('A cobrança informada não é deste pedido.')
    return payment
  }

  private async mutate(
    consumerId: string,
    claimId: string,
    change: (
      source: PaymentAggregate,
    ) =>
      | { claim: CourseCreditClaim; changed: boolean }
      | Promise<{ claim: CourseCreditClaim; changed: boolean }>,
  ): Promise<CourseCreditClaim> {
    for (let attempt = 0; attempt < 3; attempt++) {
      const paymentId = await this.lookup.paymentIdByClaim(consumerId, claimId)
      const source = paymentId ? await this.payments.findById(paymentId) : null
      if (!source || source.consumerId !== consumerId) throw new CourseCreditNotFoundError()
      const result = await change(source)
      if (!result.changed) return result.claim
      try {
        await this.payments.save(source)
        return result.claim
      } catch (error) {
        if (!(error instanceof ConcurrencyConflictError)) throw error
      }
    }
    throw new CourseCreditConflictError(
      'O crédito do curso mudou durante a operação. Tente de novo.',
    )
  }
}
