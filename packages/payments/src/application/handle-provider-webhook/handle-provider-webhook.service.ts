import { TooManyRequestsError } from '@sistemazero/core/http'
import type { PaymentGateway } from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import { ProviderObservationExpiredError } from '../../domain/ports/provider-creation-observation'
import type { NotificationResult } from '../../domain/ports/provider-notification-queue.port'
import type { WebhookInbox } from '../../domain/ports/webhook-inbox.port'
import type { Logger } from '../../infrastructure/logging/logger'
import {
  combineNotificationOutcomes,
  creationNotificationOutcome,
  notificationFailure,
} from '../provider-notification-outcome'
import type { RecoverProviderCreationService } from '../recover-provider-creation/recover-provider-creation.service'
import { readSettlementCharge } from '../settlement/read-settlement-charge'

export interface PixWebhookItem {
  txid: string
  endToEndId?: string
}

export interface HandlePixWebhookInput {
  items: PixWebhookItem[]
}

/** Limite de itens processados por notificação (limita amplificação de chamadas à Efí). */
const MAX_ITEMS_PER_NOTIFICATION = 100

/**
 * Processa notificações de Pix recebido. Para cada item, de forma **isolada**
 * (uma falha em um item não aborta os demais nem descarta as reentregas):
 *  1. **re-consulta a cobrança na Efí** (fonte da verdade — nunca confiar só no
 *     payload do webhook);
 *  2. confere o valor pago contra o valor local (defesa em profundidade);
 *  3. dedupe apenas do efeito financeiro: um recibo antigo nunca dispensa nova leitura;
 *  4. se paga e o valor confere, marca o pagamento como PAID (gera o evento
 *     `payment.paid` no outbox) de forma idempotente.
 */
export class HandleProviderWebhookService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly inbox: WebhookInbox,
    private readonly logger: Logger,
    private readonly creationRecovery?: Pick<RecoverProviderCreationService, 'recoverCharge'>,
  ) {}

  async execute(input: HandlePixWebhookInput): Promise<NotificationResult> {
    if (input.items.length > MAX_ITEMS_PER_NOTIFICATION) {
      this.logger.warn('webhook.too_many_items', {
        received: input.items.length,
        max: MAX_ITEMS_PER_NOTIFICATION,
      })
      throw new TooManyRequestsError()
    }

    const results: NotificationResult[] = []
    for (const item of input.items) {
      // Isolamento por item: um erro não derruba o lote nem consome o dedupe
      // (markProcessed só roda no sucesso → a reentrega da Efí reprocessa).
      try {
        results.push(await this.handleItem(item))
      } catch (error) {
        this.logger.error('webhook.item_failed', {
          errorName: error instanceof Error ? error.name : 'UnknownError',
        })
        results.push(notificationFailure(error))
      }
    }
    return combineNotificationOutcomes(results)
  }

  private async handleItem(item: PixWebhookItem): Promise<NotificationResult> {
    const eventId = item.endToEndId ?? item.txid

    let payment = await this.payments.findByTxid(item.txid)
    if (!payment) {
      // No modo assíncrono o txid pode ainda não ter sido persistido — reprocessável.
      this.logger.warn('webhook.payment_not_found', { txid: item.txid })
      return { kind: 'RETRY', reason: 'SOURCE_MISSING' }
    }
    if (payment.providerCreation && !payment.providerPaymentId) {
      const recovered = await this.creationRecovery?.recoverCharge({ kind: 'PIX', txid: item.txid })
      if (!recovered || recovered.kind === 'REVIEW') {
        this.logger.warn('webhook.creation_recovery_pending', { paymentId: payment.id })
        return recovered
          ? creationNotificationOutcome(recovered)
          : { kind: 'REVIEW', reason: 'CREATION_NOT_STARTED' }
      }
      payment = await this.payments.findById(payment.id)
      if (!payment?.providerPaymentId) return { kind: 'RETRY', reason: 'SOURCE_CHANGED' }
    }
    if (
      payment.provider !== this.gateway.provider ||
      payment.method.type !== 'PIX' ||
      (payment.providerPaymentId !== null && payment.providerPaymentId !== item.txid)
    )
      return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
    const started = Date.now()
    const charge = await readSettlementCharge(this.gateway, { method: 'PIX', id: item.txid })
    if (charge.status === 'REFUNDED') return { kind: 'REVIEW', reason: 'REFUND_REQUIRES_REVIEW' }
    if (charge.status !== 'PAID') {
      this.logger.info('webhook.charge_not_paid', { txid: item.txid, status: charge.status })
      return { kind: 'RETRY', reason: 'SOURCE_NOT_READY' }
    }
    if (charge.providerPaymentId !== (payment.providerPaymentId ?? item.txid))
      throw new Error('A observação Pix pertence a outra cobrança')

    // Defesa em profundidade: o valor pago tem que bater com o valor cobrado.
    if (charge.amountInCents !== payment.amount.amountInCents) {
      // The durable receipt remains in REVIEW. Never consume a later provider change.
      this.logger.error('webhook.amount_mismatch', {
        paymentId: payment.id,
        txid: item.txid,
        expected: payment.amount.amountInCents.toString(),
        got: charge.amountInCents.toString(),
      })
      if (
        payment.flagAmountMismatch({
          expectedInCents: payment.amount.amountInCents,
          paidInCents: charge.amountInCents,
        })
      ) {
        await this.payments.save(payment)
      }
      return { kind: 'REVIEW', reason: 'AMOUNT_MISMATCH' }
    }

    const current = await this.payments.findById(payment.id)
    if (
      !current ||
      current.provider !== payment.provider ||
      current.consumerId !== payment.consumerId ||
      current.method.type !== 'PIX' ||
      current.providerPaymentId !== payment.providerPaymentId ||
      current.txid !== payment.txid ||
      current.amount.amountInCents !== payment.amount.amountInCents
    )
      return { kind: 'RETRY', reason: 'SOURCE_CHANGED' }
    if (current.status === 'REFUNDED') return { kind: 'COMPLETE' }
    if (Date.now() - started < 0 || Date.now() - started >= 15_000)
      throw new ProviderObservationExpiredError()
    payment = current
    const isNew = await this.inbox.registerIfNew({
      provider: this.gateway.provider,
      eventId,
      eventType: 'pix.received',
      payload: { txid: item.txid, endToEndId: item.endToEndId },
    })
    if (!isNew)
      return (await this.inbox.isProcessed(this.gateway.provider, eventId))
        ? { kind: 'COMPLETE' }
        : { kind: 'RETRY', reason: 'EVENT_BUSY' }
    if (Date.now() - started < 0 || Date.now() - started >= 15_000)
      throw new ProviderObservationExpiredError()
    payment.markPaid(charge.paidAt)
    await this.payments.save(payment)
    await this.inbox.markProcessed(this.gateway.provider, eventId)

    this.logger.info('webhook.payment_confirmed', { paymentId: payment.id, txid: item.txid })
    return { kind: 'COMPLETE' }
  }
}
