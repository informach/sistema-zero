import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import {
  PaymentNotFoundError,
  PaymentNotRefundableError,
  RefundInProgressError,
  RefundNotSupportedError,
} from '../../domain/payment/payment.errors'
import type { RefundOperation } from '../../domain/payment/refund-operation'
import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type {
  PaymentProviderRead,
  PaymentRepository,
} from '../../domain/ports/payment-repository.port'
import {
  ProviderFinancialReviewRequiredError,
  ProviderObservationExpiredError,
} from '../../domain/ports/provider-creation-observation'
import type { Logger } from '../../infrastructure/logging/logger'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'
import type { PlanChangeCreditService } from '../create-subscription/plan-change-credit.service'
import { type AdminPaymentView, toAdminPaymentView } from '../mappers/admin-payment-view'
import { readPaymentSettlement } from '../settlement/read-payment-settlement'

/** Operação integral no agregado Payment; CAS e outbox compartilham a mesma transação. */
export class RefundPaymentService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
    private readonly credits?: PlanChangeCreditService,
  ) {}

  async execute(id: string): Promise<AdminPaymentView> {
    const payment = await this.load(id)
    if (payment.status === 'REFUNDED') return toAdminPaymentView(payment)
    if (payment.status !== 'PAID') throw new PaymentNotRefundableError(payment.status)
    this.assertSupported(payment)
    let creditRead: PaymentProviderRead | false | undefined
    if (
      payment.planChangeCredit &&
      !['RESERVED', 'RELEASED'].includes(payment.planChangeCredit.state)
    )
      creditRead = await this.credits?.releaseIfReverted(payment)
    // Reserva e identidade de execução são uma única gravação. Não existe READY durável.
    const operation = payment.requestRefund(this.clock())
    if (!operation) {
      const existing = payment.refundOperation
      // Um executor vivo mantém autoridade. UNKNOWN/PENDING só podem ser consultados.
      if (
        existing?.state === 'EXECUTING' &&
        existing.startedAt &&
        this.clock().getTime() - Date.parse(existing.startedAt) < 120_000
      )
        return toAdminPaymentView(payment)
      return this.reconcile(id)
    }
    try {
      // A execução identificada precisa estar durável ANTES do efeito externo.
      await this.payments.save(payment, creditRead || undefined)
    } catch (error) {
      if (error instanceof ConcurrencyConflictError) return this.resolveRace(id)
      throw error
    }
    if (!operation.executionId) throw new RefundInProgressError()
    const executionSource = await this.load(id)
    const authority = executionSource.refundOperation
    if (
      !authority ||
      authority.id !== operation.id ||
      authority.executionId !== operation.executionId ||
      authority.state !== 'EXECUTING' ||
      !authority.startedAt ||
      executionSource.providerFinancialReviewPending ||
      this.clock().getTime() - Date.parse(authority.startedAt) >= 120_000 ||
      this.clock().getTime() < Date.parse(authority.startedAt)
    )
      return this.reconcile(id)
    try {
      if (operation.method === 'PIX' && operation.txid) {
        await this.gateway.refundPixCharge({
          txid: operation.txid,
          amount: payment.amount,
          refundId: operation.providerRefundId,
        })
      } else if (operation.method === 'CREDIT_CARD' && operation.providerPaymentId) {
        await this.gateway.refundCardCharge(operation.providerPaymentId, payment.amount)
      } else {
        throw new RefundNotSupportedError('fonte financeira persistida incompleta')
      }
    } catch {
      await this.observe(id, operation.executionId, 'UNKNOWN', 'PROVIDER_UNKNOWN')
      this.logger.error('payment.refund.unknown', { paymentId: id, operationId: operation.id })
      throw new RefundInProgressError()
    }
    // HTTP 200/201 confirma a solicitação, nunca a liquidação da devolução.
    await this.observe(id, operation.executionId, 'PENDING', 'REQUEST_ACCEPTED')
    return this.reconcile(id)
  }

  /** Recuperação SOMENTE LEITURA no provedor; não reenvia POST/PUT, nem libera UNKNOWN. */
  async reconcile(id: string): Promise<AdminPaymentView> {
    let payment = await this.load(id)
    if (payment.status === 'REFUNDED') return toAdminPaymentView(payment)
    const operation = payment.refundOperation
    if (!operation || operation.state === 'SUCCEEDED' || operation.state === 'REJECTED')
      return toAdminPaymentView(payment)
    // Não disputa a resposta de um executor que ainda está dentro do orçamento de rede.
    if (
      operation.state === 'EXECUTING' &&
      operation.startedAt &&
      this.clock().getTime() - Date.parse(operation.startedAt) < 120_000
    )
      return toAdminPaymentView(payment)
    try {
      // Native money uses the canonical owned reader, independent from the requested operation.
      // A newly persisted warning requires another actual GET before any full cash confirmation.
      try {
        const settlement = await readPaymentSettlement(this.payments, this.gateway, payment)
        if (settlement.kind === 'REFUNDED') return toAdminPaymentView(settlement.payment)
        payment = settlement.payment
      } catch (error) {
        if (!(error instanceof ProviderFinancialReviewRequiredError)) throw error
        // No proof from the failed read is reused. Any following operational GET starts here.
        payment = await this.load(id)
      }
      if (payment.status === 'REFUNDED') return toAdminPaymentView(payment)
      const currentOperation = payment.refundOperation
      if (
        !currentOperation ||
        currentOperation.id !== operation.id ||
        currentOperation.executionId !== operation.executionId
      )
        return toAdminPaymentView(payment)
      const readStartedAt = new Date(Date.now())
      const observation = await this.consult(currentOperation)
      const elapsed = Date.now() - readStartedAt.getTime()
      if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= 15_000)
        throw new ProviderObservationExpiredError()
      // CAS on the exact source loaded before GET. Never load again to apply a stale rejection.
      if (
        payment.observeRefund(
          currentOperation.executionId,
          observation.state,
          observation.providerStatus,
          this.clock(),
        )
      )
        await this.payments.save(payment, { providerReadStartedAt: readStartedAt })
      if (observation.state === 'UNKNOWN' && operation.state !== 'UNKNOWN')
        this.logger.error('payment.refund.unconfirmed', {
          paymentId: id,
          operationId: operation.id,
        })
    } catch (error) {
      if (error instanceof ConcurrencyConflictError) return toAdminPaymentView(await this.load(id))
      try {
        if (
          payment.observeRefund(operation.executionId, 'UNKNOWN', 'PROVIDER_UNKNOWN', this.clock())
        )
          await this.payments.save(payment)
      } catch (failure) {
        if (!(failure instanceof ConcurrencyConflictError)) throw failure
      }
      this.logger.error('payment.refund.reconciliation_pending', {
        paymentId: id,
        operationId: operation.id,
      })
    }
    return toAdminPaymentView(await this.load(id))
  }

  private async consult(
    operation: RefundOperation,
  ): Promise<{ state: 'REJECTED' | 'PENDING' | 'UNKNOWN'; providerStatus: string }> {
    if (operation.method === 'PIX' && operation.txid) {
      const result = await this.gateway.getPixRefund(operation.txid, operation.providerRefundId)
      if (
        result.providerRefundId !== operation.providerRefundId ||
        result.amountInCents.toString() !== operation.amountInCents
      ) {
        this.logger.error('payment.refund.source_mismatch', {
          paymentId: operation.paymentId,
          operationId: operation.id,
        })
        return { state: 'UNKNOWN', providerStatus: 'SOURCE_MISMATCH' }
      }
      if (result.status === 'DEVOLVIDO')
        return { state: 'UNKNOWN', providerStatus: 'MONETARY_EVIDENCE_UNAVAILABLE' }
      if (result.status === 'NAO_REALIZADO')
        return { state: 'REJECTED', providerStatus: result.status }
      return result.status === 'EM_PROCESSAMENTO'
        ? { state: 'PENDING', providerStatus: result.status }
        : { state: 'UNKNOWN', providerStatus: 'UNRECOGNIZED' }
    }
    if (operation.method === 'CREDIT_CARD' && operation.providerPaymentId) {
      const result = await this.gateway.getCardRefund(operation.providerPaymentId)
      if (
        result.providerRefundId !== operation.providerPaymentId ||
        result.amountInCents.toString() !== operation.amountInCents
      ) {
        this.logger.error('payment.refund.source_mismatch', {
          paymentId: operation.paymentId,
          operationId: operation.id,
        })
        return { state: 'UNKNOWN', providerStatus: 'SOURCE_MISMATCH' }
      }
      // paid/approved não provam ausência de estorno em voo: jamais autorizam outro POST.
      return {
        state:
          result.status === 'REFUNDED'
            ? 'UNKNOWN'
            : operation.state === 'PENDING'
              ? 'PENDING'
              : 'UNKNOWN',
        providerStatus: result.status,
      }
    }
    return { state: 'UNKNOWN', providerStatus: 'SOURCE_MISSING' }
  }

  private async observe(
    id: string,
    executionId: string,
    state: 'UNKNOWN' | 'PENDING' | 'REJECTED',
    sourceStatus: string,
  ): Promise<void> {
    const payment = await this.load(id)
    if (payment.observeRefund(executionId, state, sourceStatus, this.clock()))
      await this.payments.save(payment)
  }

  private async load(id: string): Promise<PaymentAggregate> {
    const payment = await this.payments.findById(id)
    if (!payment) throw new PaymentNotFoundError(id)
    return payment
  }

  private assertSupported(payment: PaymentAggregate): void {
    if (payment.method.type === 'PIX' && payment.txid) return
    if (payment.method.type === 'CREDIT_CARD' && payment.providerPaymentId) return
    throw new RefundNotSupportedError('boleto ou identificador do provedor ausente')
  }

  private async resolveRace(id: string): Promise<AdminPaymentView> {
    const payment = await this.load(id)
    if (payment.status === 'REFUNDED' || payment.refundOperation) return toAdminPaymentView(payment)
    throw new RefundInProgressError()
  }
}
