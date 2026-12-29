import type { FamilyPauseReminderDays } from '@sistemazero/core/family-commerce'
import { FAMILY_ORDER_FAMILY_ID_KEY } from '@sistemazero/core/family-commerce/pause-return'
import { readFamilyBonusBasis } from '@sistemazero/core/referrals'
import { DomainError } from '../shared/errors'
import type { SubscriptionAggregate } from '../subscription/subscription.aggregate'
import { isFamilyOrderSubscription } from '../subscription-recovery/billing-audience'

/**
 * Pausa mensal da família (proposta Família, "Políticas da assinatura"): cancela a próxima
 * renovação (o mesmo cancelamento pela conta, origem CUSTOMER: o acesso vai até o fim pago) e
 * agenda UM lembrete em 30 ou 60 dias. Sem reativação automática: a volta é uma nova contratação.
 */
export type PauseReminderState = 'PENDING' | 'SENT' | 'SKIPPED' | 'FAILED'
/** Por que o lembrete não saiu: a família voltou, a assinatura não terminou, ou não há contato. */
export type PauseReminderSkipReason = 'RETURNED' | 'NOT_ENDED' | 'NOT_FOUND' | 'NO_CONTACT'

export interface PauseReminder {
  subscriptionId: string
  consumerId: string
  actorId: string
  days: FamilyPauseReminderDays
  /** De onde a contagem partiu: o fim pago, ou o pedido quando ele já passou ou não é conhecido. */
  pausedFrom: Date
  remindAt: Date
  state: PauseReminderState
  attempts: number
  nextAttemptAt: Date
  messageId: string | null
  skipReason: PauseReminderSkipReason | null
  createdAt: Date
  resolvedAt: Date | null
}

/** Posse temporária do envio: só quem tem o token grava o resultado. */
export interface PauseReminderLease {
  reminder: PauseReminder
  token: string
  leaseUntil: Date
}

/** Só a assinatura MENSAL da base familiar pausa; a anual tem a sua regra de renovação. */
export function isPausableSubscription(subscription: SubscriptionAggregate): boolean {
  return (
    subscription.intervalMonths === 1 &&
    isFamilyOrderSubscription(subscription.metadata) &&
    readFamilyBonusBasis(subscription.metadata)?.cycleMonths === 1
  )
}

/** A origem ampla do pedido também existe em não-bases; não basta para oferecer pausa. */
export function readFamilyPauseScope(
  subscription: SubscriptionAggregate,
): { familyId: string; orderId: string } | null {
  const familyId = subscription.metadata[FAMILY_ORDER_FAMILY_ID_KEY]
  if (
    !isPausableSubscription(subscription) ||
    typeof familyId !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(familyId)
  )
    return null
  return {
    familyId: familyId.toLowerCase(),
    orderId: String(subscription.metadata.familyOrderId).toLowerCase(),
  }
}

/** A família pode pedir a pausa agora: mensal da família, ativa e sem cancelamento pedido. */
export function canRequestPause(subscription: SubscriptionAggregate): boolean {
  return (
    isPausableSubscription(subscription) &&
    subscription.status === 'ACTIVE' &&
    !subscription.cancelRequestedAt
  )
}

/**
 * O serviço aceita gravar o lembrete também na repetição do pedido: a assinatura que a própria
 * família já pediu para encerrar (outra aba, ou o pedido que esperava a operadora).
 */
export function acceptsPauseReminder(subscription: SubscriptionAggregate): boolean {
  return (
    canRequestPause(subscription) ||
    (isPausableSubscription(subscription) && subscription.cancellationRecord?.origin === 'CUSTOMER')
  )
}

export type PauseReminderDecision =
  | { kind: 'send' }
  | { kind: 'check_return'; scope: { familyId: string; orderId: string } }
  /** O encerramento pedido ainda espera a operadora: olha de novo mais tarde. */
  | { kind: 'wait' }
  | { kind: 'skip'; reason: PauseReminderSkipReason }

/**
 * No dia do lembrete: só avisa se a assinatura pausada terminou e a família ainda não voltou
 * (outra base financiada da mesma família, conferida na fonte de pedidos). Assinatura ativa sem pedido de
 * cancelamento não é pausa (nada a lembrar).
 */
export function pauseReminderDecision(input: {
  reminder: Pick<PauseReminder, 'subscriptionId' | 'consumerId'>
  subscription: SubscriptionAggregate | null
  familyReturned?: boolean | null
}): PauseReminderDecision {
  const { subscription, reminder } = input
  if (
    !subscription ||
    subscription.id !== reminder.subscriptionId ||
    subscription.consumerId !== reminder.consumerId
  )
    return { kind: 'skip', reason: 'NOT_FOUND' }
  if (subscription.status !== 'CANCELED' && subscription.status !== 'EXPIRED')
    return subscription.status === 'ACTIVE' && subscription.cancelRequestedAt
      ? { kind: 'wait' }
      : { kind: 'skip', reason: 'NOT_ENDED' }
  if (!subscription.customer?.email) return { kind: 'skip', reason: 'NO_CONTACT' }
  const scope = readFamilyPauseScope(subscription)
  if (!scope) return { kind: 'wait' }
  if (input.familyReturned === undefined) return { kind: 'check_return', scope }
  if (input.familyReturned === null) return { kind: 'wait' }
  if (input.familyReturned) return { kind: 'skip', reason: 'RETURNED' }
  return { kind: 'send' }
}

/** Esperas entre tentativas de envio que falharam; depois da última, o lembrete fica FAILED. */
export const PAUSE_REMINDER_RETRY_MS: readonly number[] = Object.freeze([
  15 * 60_000,
  60 * 60_000,
  6 * 60 * 60_000,
  24 * 60 * 60_000,
])
/** Espera enquanto o encerramento pedido aguarda a operadora (não conta como tentativa). */
export const PAUSE_REMINDER_WAIT_MS = 60 * 60_000

/** Próxima tentativa depois de `attempts` falhas; `null` = desistir. */
export function nextPauseReminderAttempt(attempts: number, now: Date): Date | null {
  const wait = PAUSE_REMINDER_RETRY_MS[attempts - 1]
  return wait === undefined ? null : new Date(now.getTime() + wait)
}

export class SubscriptionPauseUnavailableError extends DomainError {
  readonly code = 'SUBSCRIPTION_PAUSE_UNAVAILABLE'
  constructor() {
    super('A pausa vale para a assinatura mensal da família que está ativa.')
  }
}
