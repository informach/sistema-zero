import { ValidationError } from '../shared/errors'

/**
 * Contestação no cartão (chargeback) observada na Efí (MP-13). A Efí põe a cobrança em
 * `contested`, um status FINAL ("ela não sai mais desse status a não ser para outro status
 * também final"): o dinheiro do pagamento saiu do lojista. A prova é a observação ESTRITA da
 * cobrança (`getCardRefund`: `charge_id` explícito, total inteiro), nunca o parser legado.
 *
 * Guardada em `metadata.chargeback` (sem coluna nova), no mesmo CAS e outbox do pagamento.
 */
export interface Chargeback {
  providerPaymentId: string
  amountInCents: string
  providerStatus: 'CONTESTED'
  observedAt: string
}

/**
 * Por que a contestação ficou para a conferência da equipe em vez de revogar sozinha: um
 * estorno nosso ainda sem desfecho no mesmo pagamento, ou um crédito (troca de plano ou curso)
 * financiado por ele que não foi devolvido. Revogar só o que o pagamento concedeu não cabe
 * sem decidir antes o que fazer com o outro efeito.
 */
export type ChargebackReviewReason = 'REFUND_IN_FLIGHT' | 'CREDIT_LINKED'

export interface ChargebackReview extends Chargeback {
  reason: ChargebackReviewReason
}

/** A observação estrita da cobrança de cartão, como o gateway a devolve. */
export interface ChargebackObservation {
  providerRefundId: string
  amountInCents: bigint
  status: string
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function instant(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString() === value
  )
}

function readBase(value: Record<string, unknown>, what: string): Chargeback {
  if (
    typeof value.providerPaymentId !== 'string' ||
    value.providerPaymentId.length === 0 ||
    typeof value.amountInCents !== 'string' ||
    !/^[1-9]\d*$/.test(value.amountInCents) ||
    value.providerStatus !== 'CONTESTED' ||
    !instant(value.observedAt)
  )
    throw new ValidationError(`${what} persistida inválida`)
  return {
    providerPaymentId: value.providerPaymentId,
    amountInCents: value.amountInCents,
    providerStatus: 'CONTESTED',
    observedAt: value.observedAt,
  }
}

/** Ausência é "sem contestação". Valor presente inválido nunca vira ausência. */
export function readChargeback(value: unknown): Chargeback | null {
  if (value === undefined) return null
  if (!record(value)) throw new ValidationError('Contestação persistida inválida')
  return readBase(value, 'Contestação')
}

export function readChargebackReview(value: unknown): ChargebackReview | null {
  if (value === undefined) return null
  if (!record(value)) throw new ValidationError('Conferência da contestação persistida inválida')
  const base = readBase(value, 'Conferência da contestação')
  if (value.reason !== 'REFUND_IN_FLIGHT' && value.reason !== 'CREDIT_LINKED')
    throw new ValidationError('Conferência da contestação persistida inválida')
  return { ...base, reason: value.reason }
}
