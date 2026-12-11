import type { SubscriptionAggregate } from '../../domain/subscription/subscription.aggregate'
import type { SubscriptionStatus } from '../../domain/subscription/subscription.status'
import {
  emptySubscriptionBilling,
  type SubscriptionBillingView,
} from '../../domain/subscription/subscription-billing'
import type { SubscriptionOperation } from '../../domain/subscription/subscription-operation'
import { canRequestPause, type PauseReminder } from '../../domain/subscription-pause/pause-reminder'
import { isFamilyOrderSubscription } from '../../domain/subscription-recovery/billing-audience'

/** O lembrete da pausa que ainda vai sair (proposta Família). */
export interface PauseReminderView {
  days: PauseReminder['days']
  remindAt: string
}

export function toPauseReminderView(reminder: PauseReminder | null): PauseReminderView | null {
  return reminder?.state === 'PENDING'
    ? { days: reminder.days, remindAt: reminder.remindAt.toISOString() }
    : null
}

/** Pausa mensal da família: o botão "Pausar" e o lembrete agendado. */
export interface SubscriptionPauseView {
  available: boolean
  reminder: PauseReminderView | null
}

/** Purchaser-facing status only: no provider IDs, financial proof, actor or execution details. */
export interface PendingSubscriptionOperationView {
  kind: SubscriptionOperation['kind']
  state: 'READY' | 'EXECUTING' | 'UNKNOWN'
}

export function pendingOperationView(
  operation: SubscriptionOperation | null,
): PendingSubscriptionOperationView | null {
  if (!operation || !['READY', 'EXECUTING', 'UNKNOWN'].includes(operation.state)) return null
  return {
    kind: operation.kind,
    state:
      operation.state === 'READY'
        ? 'READY'
        : operation.state === 'EXECUTING'
          ? 'EXECUTING'
          : 'UNKNOWN',
  }
}

/** Representação de leitura de uma assinatura, exposta na API (sem dados sensíveis). */
export interface SubscriptionView {
  id: string
  consumerId: string
  status: SubscriptionStatus
  intervalMonths: number
  /** Total de cobranças; null = ilimitado. */
  repeats: number | null
  amountInCents: string
  currency: string
  /** Dados seguros do cartão (NUNCA token/PAN — só bandeira/últimos dígitos). */
  card: { brand: string; last4: string }
  cyclesCompleted: number
  lastChargeAt: string | null
  description: string | null
  metadata: Record<string, unknown>
  providerSubscriptionId: string | null
  cancelRequestedAt: string | null
  canceledAt: string | null
  createdAt: string
  /**
   * Pagamento do 1º CICLO quando a criação já o expôs (o funil linka o
   * `paymentId` ao lead sem esperar o webhook). Ausente/null nas leituras
   * posteriores — os ciclos são consultáveis via `payment.paid`.
   */
  firstPayment?: { id: string; status: string; paidAt: string | null } | null
  /**
   * Lote 15: o período pago, a cobrança paga do ciclo em curso e a próxima cobrança observada
   * (`GET /subscriptions/:id`; o funil lê o plano da família antes de cotar a troca). Ausente na
   * criação e no cancelamento.
   */
  billing?: SubscriptionBillingView
  /**
   * Lote 15: troca de cartão ou nova tentativa de cobrança em andamento (`GET
   * /subscriptions/:id`). Com ela, o funil não troca o plano (`busy`). Ausente na criação.
   */
  pendingOperation?: PendingSubscriptionOperationView | null
}

/**
 * View PÚBLICA de "minhas assinaturas" (self-service do assinante): sem
 * consumerId/metadata/providerSubscriptionId (internos de operação).
 */
export interface MySubscriptionView {
  renewalManagement?: 'family' | 'purchaser'
  offerId: string | null
  id: string
  status: SubscriptionStatus
  intervalMonths: number
  repeats: number | null
  amountInCents: string
  currency: string
  card: { brand: string; last4: string }
  cyclesCompleted: number
  lastChargeAt: string | null
  description: string | null
  cancelRequestedAt: string | null
  canceledAt: string | null
  createdAt: string
  pendingOperation: PendingSubscriptionOperationView | null
  billing: SubscriptionBillingView
  pause: SubscriptionPauseView
}

export function toMySubscriptionView(subscription: SubscriptionAggregate): MySubscriptionView {
  return {
    renewalManagement: isFamilyOrderSubscription(subscription.metadata) ? 'family' : 'purchaser',
    offerId:
      typeof subscription.metadata.offerId === 'string' ? subscription.metadata.offerId : null,
    id: subscription.id,
    status: subscription.status,
    intervalMonths: subscription.intervalMonths,
    repeats: subscription.repeats,
    amountInCents: subscription.amount.amountInCents.toString(),
    currency: subscription.amount.currency,
    card: { brand: subscription.card.brand, last4: subscription.card.last4 },
    cyclesCompleted: subscription.cyclesCompleted,
    lastChargeAt: subscription.lastChargeAt ? subscription.lastChargeAt.toISOString() : null,
    description: subscription.description,
    cancelRequestedAt: subscription.cancelRequestedAt?.toISOString() ?? null,
    canceledAt: subscription.canceledAt ? subscription.canceledAt.toISOString() : null,
    createdAt: subscription.createdAt.toISOString(),
    pendingOperation: null,
    billing: emptySubscriptionBilling(),
    pause: { available: canRequestPause(subscription), reminder: null },
  }
}

/** A visão da equipe: a mesma do consumidor, mais o e-mail de quem paga (conta de teste, Lote 12). */
export function toAdminSubscriptionView(
  subscription: SubscriptionAggregate,
): SubscriptionView & { customerEmail: string | null } {
  return {
    ...toSubscriptionView(subscription),
    customerEmail: subscription.customer?.email ?? null,
  }
}

export function toSubscriptionView(
  subscription: SubscriptionAggregate,
  firstPayment?: { id: string; status: string; paidAt: string | null } | null,
): SubscriptionView {
  return {
    id: subscription.id,
    consumerId: subscription.consumerId,
    status: subscription.status,
    intervalMonths: subscription.intervalMonths,
    repeats: subscription.repeats,
    amountInCents: subscription.amount.amountInCents.toString(),
    currency: subscription.amount.currency,
    card: { brand: subscription.card.brand, last4: subscription.card.last4 },
    cyclesCompleted: subscription.cyclesCompleted,
    lastChargeAt: subscription.lastChargeAt ? subscription.lastChargeAt.toISOString() : null,
    description: subscription.description,
    metadata: Object.fromEntries(
      Object.entries(subscription.metadata).filter(
        ([key]) => key !== 'planChangeCreditSource' && key !== 'recurringAmountChanges',
      ),
    ),
    providerSubscriptionId: subscription.providerSubscriptionId,
    cancelRequestedAt: subscription.cancelRequestedAt?.toISOString() ?? null,
    canceledAt: subscription.canceledAt ? subscription.canceledAt.toISOString() : null,
    createdAt: subscription.createdAt.toISOString(),
    firstPayment: firstPayment ?? null,
  }
}
