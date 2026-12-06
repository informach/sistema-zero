import type {
  PartialRefundCommand,
  PartialRefundReceipt,
} from '@sistemazero/core/commerce/family-order'
import { sameRefundAttribution } from '../../domain/payment/family-refund-attribution'
import {
  type PartialRefund,
  PartialRefundConflictError,
  partialRefundSettledCents,
  partialRefundTerminal,
} from '../../domain/payment/partial-refund'
import type { PaymentAggregate } from '../../domain/payment/payment.aggregate'
import { PaymentNotFoundError, RefundInProgressError } from '../../domain/payment/payment.errors'
import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import { Money } from '../../domain/value-objects/money'
import type { Logger } from '../../infrastructure/logging/logger'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'

/** Orçamento de rede do executor: dentro dele, ninguém disputa a resposta do provedor. */
const EXECUTION_AUTHORITY_MS = 120_000

/**
 * Devolução parcial de um pagamento Pix (proposta Família, devolução por componente), no escopo do
 * consumidor que pediu. Mesma disciplina do estorno integral: a execução identificada fica durável
 * antes do PUT, a resposta 2xx só prova a solicitação e a liquidação vem da consulta da devolução
 * pelo id (valor conferido). Repetir a mesma chave consulta, nunca reenvia; UNKNOWN nunca libera.
 */
export class PartialRefundService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async request(consumerId: string, command: PartialRefundCommand): Promise<PartialRefundReceipt> {
    const payment = await this.load(command.paymentId, consumerId)
    const { refund, created } = payment.requestPartialRefund(
      {
        consumerId,
        key: command.key,
        amountInCents: BigInt(command.amountCents),
        reason: command.reason,
        ...(command.attribution ? { attribution: command.attribution } : {}),
      },
      this.clock(),
    )
    if (!created) return this.reconcileByKey(consumerId, command)
    try {
      await this.payments.save(payment)
    } catch (error) {
      if (error instanceof ConcurrencyConflictError) return this.reconcileByKey(consumerId, command)
      throw error
    }
    const authority = (await this.load(command.paymentId, consumerId)).partialRefunds.find(
      (item) => item.id === refund.id,
    )
    if (!authority || !this.executorAlive(authority, true))
      return this.reconcileByKey(consumerId, command)
    try {
      await this.gateway.refundPixCharge({
        txid: refund.txid,
        amount: Money.fromCents(BigInt(refund.amountInCents)),
        refundId: refund.providerRefundId,
      })
    } catch {
      await this.observe(
        command.paymentId,
        consumerId,
        refund.executionId,
        'UNKNOWN',
        'PROVIDER_UNKNOWN',
      )
      this.logger.error('payment.partial_refund.unknown', {
        paymentId: command.paymentId,
        refundId: refund.id,
      })
      throw new RefundInProgressError()
    }
    // 2xx confirma a solicitação, nunca a liquidação da devolução.
    await this.observe(
      command.paymentId,
      consumerId,
      refund.executionId,
      'PENDING',
      'REQUEST_ACCEPTED',
    )
    return this.reconcileByKey(consumerId, command)
  }

  /** Consulta SOMENTE LEITURA no provedor; não reenvia o PUT. */
  private async reconcileByKey(
    consumerId: string,
    command: PartialRefundCommand,
  ): Promise<PartialRefundReceipt> {
    const { paymentId, key } = command
    const payment = await this.load(paymentId, consumerId)
    const refund = payment.partialRefunds.find(
      (item) => item.consumerId === consumerId && item.key === key,
    )
    if (!refund) throw new RefundInProgressError()
    // Também após perder um CAS: a chave do vencedor não autoriza outro valor/motivo.
    if (
      refund.amountInCents !== String(command.amountCents) ||
      refund.reason !== command.reason ||
      !sameRefundAttribution(refund.attribution, command.attribution)
    )
      throw new PartialRefundConflictError('Esta devolução já foi pedida com outro valor.')
    if (partialRefundTerminal(refund) || this.executorAlive(refund, false))
      return toReceipt(payment, refund)
    try {
      const observed = await this.gateway.getPixRefund(refund.txid, refund.providerRefundId)
      const matches =
        observed.providerRefundId === refund.providerRefundId &&
        observed.amountInCents.toString() === refund.amountInCents
      const state = !matches
        ? 'UNKNOWN'
        : observed.status === 'DEVOLVIDO'
          ? 'SUCCEEDED'
          : observed.status === 'NAO_REALIZADO'
            ? 'REJECTED'
            : observed.status === 'EM_PROCESSAMENTO'
              ? 'PENDING'
              : 'UNKNOWN'
      if (!matches)
        this.logger.error('payment.partial_refund.source_mismatch', {
          paymentId,
          refundId: refund.id,
        })
      await this.observe(
        paymentId,
        consumerId,
        refund.executionId,
        state,
        matches ? observed.status : 'SOURCE_MISMATCH',
      )
    } catch (error) {
      if (!(error instanceof ConcurrencyConflictError)) {
        await this.observe(paymentId, consumerId, refund.executionId, 'UNKNOWN', 'PROVIDER_UNKNOWN')
        this.logger.error('payment.partial_refund.reconciliation_pending', {
          paymentId,
          refundId: refund.id,
        })
      }
    }
    const after = await this.load(paymentId, consumerId)
    const current = after.partialRefunds.find((item) => item.id === refund.id) ?? refund
    return toReceipt(after, current)
  }

  private executorAlive(refund: PartialRefund, requireExecuting: boolean): boolean {
    if (refund.state !== 'EXECUTING') return false
    const elapsed = this.clock().getTime() - Date.parse(refund.startedAt)
    return requireExecuting
      ? elapsed >= 0 && elapsed < EXECUTION_AUTHORITY_MS
      : elapsed < EXECUTION_AUTHORITY_MS
  }

  private async observe(
    paymentId: string,
    consumerId: string,
    executionId: string,
    state: 'UNKNOWN' | 'PENDING' | 'SUCCEEDED' | 'REJECTED',
    providerStatus: string,
  ): Promise<void> {
    const payment = await this.load(paymentId, consumerId)
    if (payment.observePartialRefund(executionId, state, providerStatus, this.clock()))
      await this.payments.save(payment)
  }

  /** Pagamento de outro consumidor responde como inexistente. */
  private async load(id: string, consumerId: string): Promise<PaymentAggregate> {
    const payment = await this.payments.findById(id)
    if (!payment || payment.consumerId !== consumerId) throw new PaymentNotFoundError(id)
    return payment
  }
}

function toReceipt(payment: PaymentAggregate, refund: PartialRefund): PartialRefundReceipt {
  return {
    refund: {
      id: refund.id,
      paymentId: refund.paymentId,
      key: refund.key,
      amountCents: Number(refund.amountInCents),
      state: refund.state.toLowerCase() as PartialRefundReceipt['refund']['state'],
      providerStatus: refund.providerStatus,
      requestedAt: refund.requestedAt,
      completedAt: refund.completedAt,
    },
    refundedCents: Number(partialRefundSettledCents(payment.partialRefunds)),
  }
}
