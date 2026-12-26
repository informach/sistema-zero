import type { BillingPeriod } from '@sistemazero/core/billing'
import type { ProviderSubscription } from '../ports/payment-gateway.port'
import { ValidationError } from '../shared/errors'

export interface SubscriptionScheduleObservation {
  nextExecution: string | null
  observedAt: string
}
/**
 * A cobrança PAGA do ciclo em curso (a mesma linha do `paidPeriod`: PAID e com período
 * verificado). Lote 15: o funil usa o valor pago (nunca o preço de tabela) no crédito da troca e
 * o `paymentId` para notar que a assinatura renovou no meio da troca (`PLAN_CHANGE_STALE`).
 */
export interface SubscriptionPaidCycleView {
  paymentId: string
  amountInCents: number
  paidAt: string | null
}
export interface SubscriptionBillingView {
  /** Projeção de leitura; a autoridade financeira é o CAS do Payment de origem. */
  fundingBusy?: boolean
  /** Cancelar a renovação não resolve uma primeira cobrança ainda em análise. */
  firstChargePending?: boolean
  nextExecution: string | null
  scheduleObservedAt: string | null
  paidPeriod: BillingPeriod | null
  paidCycle: SubscriptionPaidCycleView | null
}
export function emptySubscriptionBilling(): SubscriptionBillingView {
  return { nextExecution: null, scheduleObservedAt: null, paidPeriod: null, paidCycle: null }
}

export function readScheduleObservation(
  value: SubscriptionScheduleObservation,
): SubscriptionScheduleObservation {
  const observed = new Date(value.observedAt)
  if (!Number.isFinite(observed.getTime()) || observed.toISOString() !== value.observedAt)
    throw new ValidationError('Observação de calendário inválida')
  if (value.nextExecution !== null) {
    const date = new Date(`${value.nextExecution}T12:00:00.000Z`)
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(value.nextExecution) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value.nextExecution
    )
      throw new ValidationError('Data de calendário inválida')
  }
  return { nextExecution: value.nextExecution, observedAt: observed.toISOString() }
}

export function observeSubscriptionSchedule(
  source: ProviderSubscription,
  observedAt: Date,
): SubscriptionScheduleObservation {
  return readScheduleObservation({
    nextExecution: source.status === 'ACTIVE' ? (source.nextExecution ?? null) : null,
    observedAt: observedAt.toISOString(),
  })
}

/** Advisory read projection only. It grants no access and cannot authorize a charge. */
export interface SubscriptionBillingRepository {
  recordSchedule(input: {
    subscriptionId: string
    consumerId: string
    provider: string
    providerSubscriptionId: string
    intervalMonths: number
    observation: SubscriptionScheduleObservation
  }): Promise<void>
  readForSubscriptions(ids: string[], now: Date): Promise<Map<string, SubscriptionBillingView>>
}
