import { GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS } from '@sistemazero/core/security'
import { DomainError } from '../shared/errors'
import type { SubscriptionAggregate } from '../subscription/subscription.aggregate'

/**
 * A cobrança da família (Mesa da família, lote 6): qualquer adulto CONFIRMADO e ATUAL da família
 * vê a assinatura do pacote e o histórico, e pode pausar ou cancelar a renovação. Trocar o cartão,
 * incluir criança e cobrança nova seguem só com quem paga (`manage_billing`). A família vem SEMPRE
 * do Auth (`billing_view_scope` pela conta do pedido), nunca do corpo nem da query.
 */
export interface FamilyBillingScope {
  familyId: string
  familyVersion: number
  principalAccountId: string
  /** Adultos atuais (a conta do pedido entre eles), por id. */
  adultAccountIds: readonly string[]
  adultFirstNames: Readonly<Record<string, string | null>>
  callerCanManageBilling: boolean
  /**
   * Só quando a leitura levou a sessão regular: `null` = sessão morta ou de outra conta;
   * `authenticatedAt` (segundos, `0` = desconhecida) é a hora da última autenticação REAL que o
   * Auth leu no banco. Pausar e cancelar pela família pedem essa hora nos últimos 15 minutos.
   */
  session?: { authenticatedAt: number } | null
}

/** Porta da leitura no Auth: `null` = a conta não é adulto atual de uma família (recusa). */
export interface FamilyBillingAuthority {
  readScope(
    accountId: string,
    options?: { regularSessionId?: string },
  ): Promise<FamilyBillingScope | null>
}

/** E-mail e primeiro nome das contas dos adultos (rota interna do Auth). Só o servidor lê. */
export interface FamilyAdultContact {
  accountId: string
  email: string
  firstName: string | null
}
export interface FamilyAdultContacts {
  read(accountIds: readonly string[]): Promise<FamilyAdultContact[]>
}

export type FamilySubscriptionActionKind = 'pause' | 'cancel'
export interface FamilySubscriptionAction {
  subscriptionId: string
  familyId: string
  action: FamilySubscriptionActionKind
  actorAccountId: string
  requestedAt: Date
  /** Dias do lembrete da pausa pedidos na ação (o aviso diz quando o lembrete chega). */
  reminderDays?: number | null
}

/**
 * A trava da primeira ação aceita (tabela `family_subscription_actions`). `claim` grava se não
 * houver nenhuma e devolve a que vale (a gravada agora ou a de antes); `release` desfaz a própria,
 * só quando o pedido não chegou a ser registrado.
 */
export interface FamilySubscriptionActionRepository {
  find(subscriptionId: string): Promise<FamilySubscriptionAction | null>
  claim(
    action: FamilySubscriptionAction,
  ): Promise<{ claimed: boolean; current: FamilySubscriptionAction }>
  release(action: FamilySubscriptionAction): Promise<void>
}

/**
 * O aviso DURÁVEL aos adultos (tabela `family_subscription_notices`, um registro por destinatário):
 * gravado depois que a ação foi aceita, com tentativas e próximo horário; o trabalhador
 * (`FamilySubscriptionNoticeWorker`) reenvia até entregar ao Messaging ou desistir.
 */
export type FamilySubscriptionNoticeState = 'PENDING' | 'SENT' | 'SKIPPED' | 'FAILED'
export interface FamilySubscriptionNotice {
  subscriptionId: string
  accountId: string
  familyId: string
  action: FamilySubscriptionActionKind
  actorAccountId: string
  reminderDays: number | null
  state: FamilySubscriptionNoticeState
  attempts: number
  nextAttemptAt: Date
}
export interface FamilySubscriptionNoticeLease {
  notice: FamilySubscriptionNotice
  token: string
  leaseUntil: Date
}
export interface FamilySubscriptionNoticeRepository {
  /**
   * Grava um aviso por adulto (repetir não duplica: chave assinatura + conta) e marca a ação
   * como avisada. Só vale para a ação gravada (mesma ação, ator e hora).
   */
  enqueue(input: {
    action: FamilySubscriptionAction
    recipients: readonly string[]
    reminderDays: number | null
    now: Date
  }): Promise<number>
  /** Ações aceitas (pedido de encerramento gravado) que ainda não viraram avisos. */
  listUnnotified(input: {
    now: Date
    olderThan: Date
    limit: number
  }): Promise<Array<FamilySubscriptionAction & { reminderDays: number | null }>>
  claimDue(input: {
    now: Date
    limit: number
    leaseMs: number
  }): Promise<FamilySubscriptionNoticeLease[]>
  markSent(lease: FamilySubscriptionNoticeLease, messageId: string, now: Date): Promise<void>
  markSkipped(lease: FamilySubscriptionNoticeLease, now: Date): Promise<void>
  postpone(lease: FamilySubscriptionNoticeLease, nextAttemptAt: Date, now: Date): Promise<void>
  markFailed(lease: FamilySubscriptionNoticeLease, now: Date): Promise<void>
}

/** Leitura das assinaturas do pacote da família (escopo da família do Auth). */
export interface FamilySubscriptionReadRepository {
  /** Assinaturas do pedido familiar desta família (mais novas primeiro; teto interno). */
  listByFamily(familyId: string): Promise<SubscriptionAggregate[]>
  /** `null` se o id não existe, é de outra família ou não é do pedido familiar (vira 404). */
  findByFamilyAndId(familyId: string, id: string): Promise<SubscriptionAggregate | null>
}

/** A família da assinatura do pedido familiar, ou `null` (assinatura comum). */
export function familyIdOfSubscription(subscription: SubscriptionAggregate): string | null {
  const metadata = subscription.metadata
  const familyId = metadata.familyId
  return metadata.billingAudienceSource === 'family-order-v1' &&
    typeof familyId === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(familyId)
    ? familyId.toLowerCase()
    : null
}

/** Primeiro nome para exibir: a primeira palavra, até 80 caracteres; vazio vira `null`. */
export function firstNameOf(value: string | null | undefined): string | null {
  const first = value?.trim().split(/\s+/)[0] ?? ''
  return first ? first.slice(0, 80) : null
}

/** A conta não é adulto atual de uma família (ex-membro, sem família): recusa com código. */
export class FamilyBillingScopeRequiredError extends DomainError {
  readonly code = 'FAMILY_BILLING_SCOPE_REQUIRED'
  constructor() {
    super('Só um adulto atual da família vê e muda a assinatura da família.')
  }
}

/** O Auth não respondeu a tempo (ou respondeu fora do contrato): nunca vira "sem família". */
export class FamilyBillingUnavailableError extends DomainError {
  readonly code = 'FAMILY_BILLING_UNAVAILABLE'
  constructor() {
    super('Não foi possível confirmar a família agora. Tente de novo em instantes.')
  }
}

/** Outra ação já foi aceita nesta assinatura (pausa e cancelamento ao mesmo tempo, ou depois). */
export class FamilySubscriptionActionTakenError extends DomainError {
  readonly code = 'FAMILY_SUBSCRIPTION_ACTION_TAKEN'
  constructor(readonly action: FamilySubscriptionActionKind) {
    super(
      action === 'pause'
        ? 'A renovação desta assinatura já foi pausada por um adulto da família.'
        : 'A renovação desta assinatura já foi cancelada por um adulto da família.',
    )
  }
}

/**
 * Pausar, cancelar, trocar o cartão e pagar de novo pedem login recente (15 minutos). O Família
 * abre o "confirmar que é você" com este código, como nas outras ações sensíveis do responsável.
 */
export class ParentReauthRequiredError extends DomainError {
  readonly code = 'PARENT_REAUTH_REQUIRED'
  readonly maxAgeSeconds = GUARDIAN_RECENT_AUTH_MAX_AGE_SECONDS
  constructor(message = 'Confirme que é você para mudar a assinatura da família.') {
    super(message)
  }
}
