import { TooManyRequestsError } from '@sistemazero/core/http'
import { readPurchaseContractReference } from '../../domain/payment/purchase-contract-reference'
import type {
  PaymentGateway,
  ProviderNotificationEntry,
} from '../../domain/ports/payment-gateway.port'
import type { PaymentRepository } from '../../domain/ports/payment-repository.port'
import type { NotificationResult } from '../../domain/ports/provider-notification-queue.port'
import type { WebhookInbox } from '../../domain/ports/webhook-inbox.port'
import type { Logger } from '../../infrastructure/logging/logger'
import type { HandleSubscriptionNotificationService } from '../handle-subscription-notification/handle-subscription-notification.service'
import {
  combineNotificationOutcomes,
  creationNotificationOutcome,
  notificationFailure,
} from '../provider-notification-outcome'
import type { RecoverProviderCreationService } from '../recover-provider-creation/recover-provider-creation.service'
import { readSettlementCharge } from '../settlement/read-settlement-charge'

export interface HandleBoletoNotificationInput {
  /** Token que a Efí POSTa ao `notification_url` (resolvido na fonte). */
  token: string
}

/** Limite de cobranças por notificação (limita amplificação de chamadas à Efí). */
const MAX_CHARGES_PER_NOTIFICATION = 100

/**
 * Processa notificações da API Cobranças da Efí (boleto, cartão **e** ciclos de
 * assinatura — o webhook `/webhooks/efi/cobrancas` é compartilhado). Diferente do
 * Pix (que recebe itens com `txid` no payload), aqui a Efí envia apenas um
 * **token**; resolvemos via `gateway.getNotification(token)` UMA vez e despachamos
 * cada entrada de forma **isolada**:
 *  - entrada com `subscriptionId` → ciclo de assinatura (`HandleSubscriptionNotificationService`);
 *  - entrada sem `subscriptionId` → cobrança avulsa:
 *    1. localiza o pagamento por `providerPaymentId` (para saber o método);
 *    2. **re-consulta a cobrança na Efí conforme o método** — `getCardCharge` p/
 *       cartão (onde `approved`→PAID), `getBoletoCharge` p/ boleto — fonte da verdade;
 *    3. dedupe por (cobrança + status) — o token só é consumido após sucesso;
 *    4. confere o valor pago contra o valor local (defesa em profundidade);
 *    5. transiciona o pagamento (PAID/EXPIRED/FAILED) de forma segura.
 *
 * O resultado distingue conclusão, nova tentativa e conferência. Ciclo conhecido
 * pelo vínculo local segue o handler canônico mesmo sem pai no token. Ausência
 * desse handler conserva conferência, sem confirmar o ciclo pelo caminho avulso.
 */
export class HandleBoletoNotificationService {
  constructor(
    private readonly payments: PaymentRepository,
    private readonly gateway: PaymentGateway,
    private readonly inbox: WebhookInbox,
    private readonly logger: Logger,
    private readonly subscriptions?: HandleSubscriptionNotificationService,
    private readonly creationRecovery?: Pick<
      RecoverProviderCreationService,
      'recoverNotifiedCharge'
    >,
  ) {}

  async execute(input: HandleBoletoNotificationInput): Promise<NotificationResult> {
    const notification = await this.gateway.getNotification(input.token)
    // Prefere `entries` (carrega a assinatura-pai); cai em `chargeIds` p/ compat.
    const all: ProviderNotificationEntry[] =
      notification.entries && notification.entries.length > 0
        ? notification.entries
        : notification.chargeIds.map((chargeId) => ({ chargeId }))
    const parents = notification.subscriptions ?? []
    if (all.length + parents.length > MAX_CHARGES_PER_NOTIFICATION) {
      this.logger.warn('cobrancas.notification.too_many_entries', {
        received: all.length + parents.length,
        max: MAX_CHARGES_PER_NOTIFICATION,
      })
      throw new TooManyRequestsError()
    }
    if (all.length === 0 && parents.length === 0)
      return { kind: 'RETRY', reason: 'SOURCE_NOT_READY' }
    const results: NotificationResult[] = []
    const blockedParents = new Map<string, NotificationResult>()
    for (const parent of parents) {
      let result: NotificationResult
      try {
        result = this.subscriptions
          ? await this.subscriptions.handleParentNotification(parent)
          : { kind: 'REVIEW', reason: 'SUBSCRIPTION_HANDLER_UNAVAILABLE' }
      } catch (error) {
        result = notificationFailure(error)
      }
      results.push(result)
      if (result.kind !== 'COMPLETE') blockedParents.set(parent.subscriptionId, result)
    }
    for (const entry of all) {
      // Isolamento por cobrança: um erro não derruba o lote nem consome o dedupe.
      try {
        const blocked = entry.subscriptionId ? blockedParents.get(entry.subscriptionId) : undefined
        if (blocked) {
          results.push(blocked)
          continue
        }
        if (entry.subscriptionId) {
          results.push(
            this.subscriptions
              ? await this.subscriptions.handleNotificationCycle({
                  subscriptionId: entry.subscriptionId,
                  chargeId: entry.chargeId,
                  referenceConflict: entry.referenceConflict,
                })
              : { kind: 'REVIEW', reason: 'SUBSCRIPTION_HANDLER_UNAVAILABLE' },
          )
        } else {
          results.push(await this.handleCharge(entry))
        }
      } catch (error) {
        this.logger.error('cobrancas.notification.item_failed', {
          chargeId: entry.chargeId,
          subscriptionId: entry.subscriptionId,
          errorName: error instanceof Error ? error.name : 'UnknownError',
        })
        results.push(notificationFailure(error))
      }
    }
    return combineNotificationOutcomes(results)
  }

  private async handleCharge(entry: ProviderNotificationEntry): Promise<NotificationResult> {
    const { chargeId } = entry
    // Localiza o pagamento ANTES de consultar, para escolher o endpoint certo por
    // método (boleto e cartão divergem no mapeamento de status: `approved` é
    // PENDING no boleto e PAID no cartão).
    let payment = await this.payments.findByProviderPaymentId(this.gateway.provider, chargeId)
    if (!payment) {
      if (entry.referenceConflict) return { kind: 'REVIEW', reason: 'REFERENCE_CONFLICT' }
      if (!this.creationRecovery) return { kind: 'REVIEW', reason: 'SOURCE_MISSING' }
      const recovered = await this.creationRecovery.recoverNotifiedCharge(
        chargeId,
        entry.localReference,
      )
      if (recovered.kind === 'REVIEW') return creationNotificationOutcome(recovered)
      payment = await this.payments.findById(recovered.sourceId)
      if (!payment?.providerPaymentId || payment.providerPaymentId !== chargeId)
        return { kind: 'RETRY', reason: 'SOURCE_CHANGED' }
    }
    if (payment.subscriptionId)
      return this.subscriptions
        ? this.subscriptions.handleNotificationCycle({
            chargeId,
            referenceConflict: entry.referenceConflict,
          })
        : { kind: 'REVIEW', reason: 'SUBSCRIPTION_HANDLER_UNAVAILABLE' }
    if (payment.method.type === 'PIX') return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }

    // Re-consulta na fonte da verdade conforme o método.
    const charge =
      payment.providerCreation || readPurchaseContractReference(payment.metadata)
        ? await readSettlementCharge(this.gateway, { method: payment.method.type, id: chargeId })
        : payment.method.type === 'CREDIT_CARD'
          ? await this.gateway.getCardCharge(chargeId)
          : await this.gateway.getBoletoCharge(chargeId)
    if (charge.providerPaymentId !== chargeId)
      return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
    if (payment.status === 'REFUNDED') return { kind: 'COMPLETE' }
    if (charge.status === 'REFUNDED') return { kind: 'REVIEW', reason: 'REFUND_REQUIRES_REVIEW' }
    if ((charge.status === 'FAILED' || charge.status === 'EXPIRED') && payment.status === 'PAID')
      return { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
    if (charge.status === 'PAID' && charge.amountInCents !== payment.amount.amountInCents) {
      if (
        payment.flagAmountMismatch({
          expectedInCents: payment.amount.amountInCents,
          paidInCents: charge.amountInCents,
        })
      )
        await this.payments.save(payment)
      return { kind: 'REVIEW', reason: 'AMOUNT_MISMATCH' }
    }

    // Dedupe por (cobrança + status): o token só é consumido em markProcessed →
    // falha no meio NÃO descarta a reentrega. Status diferentes reprocessam.
    const eventId = `cobrancas:${chargeId}:${charge.status}`
    const isNew = await this.inbox.registerIfNew({
      provider: this.gateway.provider,
      eventId,
      eventType: 'cobrancas.notification',
      payload: { chargeId, status: charge.status },
    })
    if (!isNew) {
      this.logger.info('cobrancas.notification.duplicate_ignored', { eventId })
      if (!(await this.inbox.isProcessed(this.gateway.provider, eventId)))
        return { kind: 'RETRY', reason: 'EVENT_BUSY' }
      return charge.status === 'PAID' && payment.status !== 'PAID'
        ? { kind: 'REVIEW', reason: 'PROVIDER_MISMATCH' }
        : { kind: 'COMPLETE' }
    }

    if (charge.status === 'PAID') {
      payment.markPaid(charge.paidAt)
    } else if (charge.status === 'EXPIRED' && payment.status === 'PENDING') {
      payment.markExpired()
    } else if (charge.status === 'FAILED' && payment.status === 'PENDING') {
      payment.markFailed(charge.failureReason ?? 'Cobrança cancelada/não paga no provedor')
    } else {
      // Status não-terminal (ou pagamento já fora de PENDING): nada a fazer.
      this.logger.info('cobrancas.notification.no_op', {
        chargeId,
        chargeStatus: charge.status,
        paymentStatus: payment.status,
      })
      await this.inbox.markProcessed(this.gateway.provider, eventId)
      return { kind: 'COMPLETE' }
    }

    await this.payments.save(payment)
    await this.inbox.markProcessed(this.gateway.provider, eventId)
    this.logger.info('cobrancas.notification.processed', {
      paymentId: payment.id,
      chargeId,
      status: payment.status,
    })
    return { kind: 'COMPLETE' }
  }
}
