/** Contratos financeiros compartilhados entre BFF e formulário, sem importar o player. */
export interface MySubscriptionView {
  offerId?: string | null
  id: string
  status: string
  /** Mensal = 1, anual = 12. */
  intervalMonths: number
  repeats: number | null
  /** Centavos serializados como STRING (bigint) → use `formatCentsStr`. */
  amountInCents: string
  currency: string
  card: { brand: string; last4: string }
  cyclesCompleted: number
  lastChargeAt: string | null
  description: string | null
  cancelRequestedAt?: string | null
  canceledAt: string | null
  createdAt: string
  pendingOperation: PendingSubscriptionOperationView | null
  /**
   * Pausa mensal da família (proposta Família): `available` quando o plano mensal ativo pode
   * pausar; `reminder` com o lembrete pedido (30 ou 60 dias). Opcional: o payments antigo não traz.
   */
  pause?: SubscriptionPauseView
  billing: {
    /** Só o Payments pode confirmar se a primeira cobrança segue pendente após o cancelamento. */
    firstChargePending?: boolean
    nextExecution: string | null
    scheduleObservedAt: string | null
    paidPeriod: { startsAt: string; endsAt: string } | null
    /**
     * A cobrança paga do ciclo em curso (lote 15: o payments passou a mandar; a troca de plano
     * calcula o crédito sobre o valor pago). Opcional: o payments antigo não traz.
     */
    paidCycle?: { paymentId: string; amountInCents: number; paidAt: string | null } | null
  }
}

/** Provider civil day, represented at UTC noon for day-only display in Brasília. Never paidAt + months. */
export function nextChargeDate(sub: MySubscriptionView, now = new Date()): Date | null {
  const day = sub.billing?.nextExecution
  const observed = new Date(sub.billing?.scheduleObservedAt ?? Number.NaN)
  const age = now.getTime() - observed.getTime()
  if (
    sub.status !== 'ACTIVE' ||
    sub.cancelRequestedAt ||
    !day ||
    !Number.isFinite(age) ||
    age < 0 ||
    age >= 24 * 60 * 60_000
  )
    return null
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    })
      .formatToParts(now)
      .map((part) => [part.type, part.value]),
  )
  if (day < `${parts.year}-${parts.month}-${parts.day}`) return null
  const date = new Date(`${day}T12:00:00.000Z`)
  return Number.isFinite(date.getTime()) &&
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    date.toISOString().slice(0, 10) === day
    ? date
    : null
}

/** Receipt of the original paid cycle; not authority for access or a new recovery window. */
export function paidSubscriptionPeriodRunning(sub: MySubscriptionView, now: Date): boolean {
  if (sub.status !== 'CANCELED' || !sub.billing?.paidPeriod) return false
  const start = new Date(sub.billing.paidPeriod.startsAt)
  const end = new Date(sub.billing.paidPeriod.endsAt)
  return (
    Number.isFinite(start.getTime()) && Number.isFinite(end.getTime()) && start <= now && now < end
  )
}

export type SubscriptionPauseReminderDays = 30 | 60

export interface SubscriptionPauseView {
  available: boolean
  reminder: { days: SubscriptionPauseReminderDays; remindAt: string } | null
}

export interface PendingSubscriptionOperationView {
  kind: 'CARD_UPDATE' | 'RETRY' | 'CANCEL'
  state: 'READY' | 'EXECUTING' | 'UNKNOWN'
}

export function pendingSubscriptionMessage(operation: PendingSubscriptionOperationView): string {
  if (operation.kind === 'CANCEL')
    return 'O cancelamento está em conferência. O período já pago continua preservado.'
  if (operation.state === 'READY')
    return operation.kind === 'RETRY'
      ? 'Há uma regularização iniciada. Confira a cobrança no histórico para continuar; nenhum novo pagamento foi confirmado.'
      : 'Há uma alteração de cartão iniciada. Abra Alterar cartão para continuar.'
  return operation.kind === 'RETRY'
    ? 'O resultado do pagamento está em conferência. Não repita a cobrança. Atualize a lista para acompanhar ou entre em contato com o atendimento.'
    : 'O resultado da alteração de cartão está em conferência. Não envie o cartão novamente. Atualize a lista para acompanhar ou entre em contato com o atendimento.'
}

export interface SubscriptionCardIntentView {
  id: string
  subscriptionId: string
  state: 'READY' | 'EXECUTING' | 'UNKNOWN' | 'SUCCEEDED' | 'REJECTED'
  expiresAt: string
  chargesNow: false
  result: string | null
}

export interface SubscriptionCardConfigView {
  available: boolean
  accountIdentifier: string | null
  environment: 'sandbox' | 'production'
}

export interface SubscriptionCardContextView {
  intent: SubscriptionCardIntentView | null
  canUpdate: boolean
  blockedBy: PendingSubscriptionOperationView | null
}

export interface SubscriptionRetryIntentView {
  id: string
  subscriptionId: string
  state: SubscriptionCardIntentView['state']
  expiresAt: string
  chargesNow: true
  amountInCents: string
  currency: 'BRL'
  terms: { period: { startsAt: string; endsAt: string }; nextExecution: string }
  result: string | null
}
export interface SubscriptionRetryContextView {
  intent: SubscriptionRetryIntentView | null
  canRegularize: boolean
  blockedBy: PendingSubscriptionOperationView | null
}
