import type { PaymentAggregate } from '../payment/payment.aggregate'

export interface ClaimedCharge {
  payment: PaymentAggregate
  /** Contador operacional persistido; não autoriza repetir um envio incerto. */
  attempts: number
}

/** Private dependency fence for one qualified credit reversal, never a public request field. */
export interface PaymentProviderRead {
  providerReadStartedAt: Date
  creditReversal?: {
    targetSubscriptionId: string
    targetSubscriptionVersion: number
    targetPaymentId: string
    targetPaymentVersion: number
  }
}

/**
 * Port (driven) de persistência do agregado de pagamento.
 *
 * `save` grava o agregado E os eventos de domínio acumulados no outbox dentro da
 * MESMA transação (transactional outbox) — garantindo que nenhum evento se perca
 * nem seja publicado sem que o estado tenha sido persistido.
 */
export interface PaymentRepository {
  /** A provider observation must retain its original start through local locks and commit checks. */
  save(payment: PaymentAggregate, options?: PaymentProviderRead): Promise<void>
  findById(id: string): Promise<PaymentAggregate | null>
  findByIdempotencyKey(consumerId: string, idempotencyKey: string): Promise<PaymentAggregate | null>
  findByTxid(txid: string): Promise<PaymentAggregate | null>
  findByProviderPaymentId(
    provider: string,
    providerPaymentId: string,
  ): Promise<PaymentAggregate | null>

  /**
   * Reivindica (claim) um lote de pagamentos PENDING aguardando criação de
   * cobrança no provedor (modo assíncrono — Pix ou boleto). Seguro para múltiplas
   * instâncias via `FOR UPDATE SKIP LOCKED`. Persiste a execução permanente antes
   * de devolver o lote; nenhuma expiração recoloca uma execução iniciada na fila.
   */
  claimPendingCharges(limit: number): Promise<ClaimedCharge[]>

  /**
   * Selects due bound charges and uncertain Pix executions. Durably records the
   * read attempt in a short SKIP LOCKED transaction before returning; no source
   * version, financial facts or send permission changes. Failed lookups rotate
   * behind other due sources; olderThanMs also spaces subsequent read attempts.
   */
  findStalePendingCharges(limit: number, olderThanMs: number): Promise<PaymentAggregate[]>
  /** Somente operações já executadas: o worker consulta a fonte e nunca reenvia o efeito. */
  findPendingRefundIds(limit: number, olderThanMs: number, afterId?: string): Promise<string[]>
}
