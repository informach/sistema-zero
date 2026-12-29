import {
  type FamilyAdultContacts,
  type FamilyBillingAuthority,
  type FamilySubscriptionNoticeLease,
  type FamilySubscriptionNoticeRepository,
  firstNameOf,
} from '../../domain/family-billing/family-billing'
import type { SubscriptionBillingRepository } from '../../domain/subscription/subscription-billing'
import type { RecoveryMessagingGateway } from '../../domain/subscription-recovery/recovery-messaging.port'
import type { Logger } from '../../infrastructure/logging/logger'

/** Modelos do Messaging (seed `family-subscription-notice-templates.ts`). */
export const FAMILY_SUBSCRIPTION_PAUSED_TEMPLATE_KEY = 'family-subscription-paused'
export const FAMILY_SUBSCRIPTION_CANCELED_TEMPLATE_KEY = 'family-subscription-canceled'

/** Espera entre as tentativas (a 1ª falha espera 1 min); depois da última, FAILED. */
export const FAMILY_NOTICE_RETRY_DELAYS_MS = [
  60_000,
  5 * 60_000,
  15 * 60_000,
  60 * 60_000,
  6 * 60 * 60_000,
  24 * 60 * 60_000,
] as const
export const FAMILY_NOTICE_MAX_ATTEMPTS = FAMILY_NOTICE_RETRY_DELAYS_MS.length + 1

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
})

export type FamilyNoticeOutcome = 'sent' | 'skipped' | 'retry' | 'failed'

/**
 * O aviso a CADA adulto da família depois que a pausa ou o cancelamento da renovação foi ACEITO
 * (Mesa da família, lote 6). Durável: um registro por destinatário (`family_subscription_notices`)
 * que o trabalhador (`FamilySubscriptionNoticeWorker`) entrega aqui. O e-mail e o primeiro nome
 * vêm do Auth na hora (nunca do navegador, nada guardado); chave de idempotência
 * `<modelo>:<assinatura>:<conta>` no Messaging: reenviar depois de uma resposta perdida não
 * duplica. Falha (Auth fora, 429, Messaging fora) volta à fila com espera crescente.
 */
export class FamilySubscriptionNoticeService {
  constructor(
    private readonly deps: {
      authority: FamilyBillingAuthority
      contacts: FamilyAdultContacts
      messaging: Pick<RecoveryMessagingGateway, 'send'>
      billing: Pick<SubscriptionBillingRepository, 'readForSubscriptions'>
      notices: Pick<
        FamilySubscriptionNoticeRepository,
        'markSent' | 'markSkipped' | 'postpone' | 'markFailed'
      >
      familyLink: string
      logger: Logger
      clock?: () => Date
    },
  ) {}

  private now(): Date {
    return (this.deps.clock ?? (() => new Date()))()
  }

  async process(lease: FamilySubscriptionNoticeLease): Promise<FamilyNoticeOutcome> {
    const { notice } = lease
    const log = { subscriptionId: notice.subscriptionId, action: notice.action }
    let receiptId: string
    try {
      // O vínculo pode mudar enquanto o aviso espera na fila. Sem resposta do Auth,
      // a tentativa volta à fila. Uma saída confirmada encerra apenas este destinatário.
      const scope = await this.deps.authority.readScope(notice.accountId)
      if (
        scope?.familyId !== notice.familyId ||
        !scope.adultAccountIds.includes(notice.accountId)
      ) {
        await this.deps.notices.markSkipped(lease, this.now())
        return 'skipped'
      }
      const ids = [notice.accountId]
      const actorIsCurrent = scope.adultAccountIds.includes(notice.actorAccountId)
      if (actorIsCurrent && notice.actorAccountId !== notice.accountId)
        ids.push(notice.actorAccountId)
      const [contacts, billing] = await Promise.all([
        this.deps.contacts.read(ids),
        this.deps.billing.readForSubscriptions([notice.subscriptionId], this.now()),
      ])
      const recipient = contacts.find((item) => item.accountId === notice.accountId)
      if (!recipient) {
        // Conta apagada ou sem e-mail: não há a quem avisar (nunca vira outra pessoa).
        await this.deps.notices.markSkipped(lease, this.now())
        this.deps.logger.warn('family_subscription.notice_skipped', log)
        return 'skipped'
      }
      const paidEndsAt = billing.get(notice.subscriptionId)?.paidPeriod?.endsAt ?? null
      const actor = actorIsCurrent
        ? contacts.find((item) => item.accountId === notice.actorAccountId)
        : undefined
      const nome = firstNameOf(recipient.firstName) ?? 'família'
      const templateKey =
        notice.action === 'pause'
          ? FAMILY_SUBSCRIPTION_PAUSED_TEMPLATE_KEY
          : FAMILY_SUBSCRIPTION_CANCELED_TEMPLATE_KEY
      const receipt = await this.deps.messaging.send({
        idempotencyKey: `${templateKey}:${notice.subscriptionId}:${notice.accountId}`,
        channel: 'email',
        templateKey,
        recipient: { name: nome, email: recipient.email },
        variables: {
          nome,
          quem:
            notice.accountId === notice.actorAccountId
              ? 'Você'
              : (firstNameOf(actor?.firstName) ?? 'Um adulto da família'),
          data: paidEndsAt
            ? `${DATE_FORMAT.format(new Date(paidEndsAt))} (horário de Brasília)`
            : 'consulte a validade em Compras',
          link: new URL('/conta/compras', this.deps.familyLink).toString(),
          ...(notice.action === 'pause' && notice.reminderDays
            ? { dias: String(notice.reminderDays) }
            : {}),
        },
      })
      if (receipt.status === 'FAILED' || receipt.status === 'SUPPRESSED') {
        await this.deps.notices.markFailed(lease, this.now())
        this.deps.logger.warn('family_subscription.notice_not_sent', {
          ...log,
          status: receipt.status,
        })
        return 'failed'
      }
      receiptId = receipt.id
    } catch {
      return this.retry(lease)
    }
    await this.deps.notices.markSent(lease, receiptId, this.now())
    return 'sent'
  }

  private async retry(lease: FamilySubscriptionNoticeLease): Promise<FamilyNoticeOutcome> {
    const attempt = lease.notice.attempts + 1
    const log = { subscriptionId: lease.notice.subscriptionId, attempts: attempt }
    const now = this.now()
    const delay = FAMILY_NOTICE_RETRY_DELAYS_MS[attempt - 1]
    if (delay === undefined || attempt >= FAMILY_NOTICE_MAX_ATTEMPTS) {
      await this.deps.notices.markFailed(lease, now)
      // ERROR: alertável (o adulto não recebeu o aviso). Só ids no log.
      this.deps.logger.error('family_subscription.notice_failed', log)
      return 'failed'
    }
    await this.deps.notices.postpone(lease, new Date(now.getTime() + delay), now)
    this.deps.logger.warn('family_subscription.notice_retry', log)
    return 'retry'
  }
}

/**
 * Grava os avisos de uma ação aceita quando o pedido não conseguiu (Auth fora no momento, queda
 * entre o aceite e a gravação): lê os adultos atuais pela conta de quem pediu e grava um aviso
 * por adulto. Ação de outra família, ou de quem saiu dela, marca a ação sem avisos.
 */
export class FamilySubscriptionNoticeSweeper {
  constructor(
    private readonly deps: {
      authority: FamilyBillingAuthority
      notices: Pick<FamilySubscriptionNoticeRepository, 'listUnnotified' | 'enqueue'>
      logger: Logger
      clock?: () => Date
      /** Quanto o pedido tem para gravar sozinho antes de a varredura assumir. */
      graceMs?: number
    },
  ) {}

  async sweep(limit: number): Promise<number> {
    const now = (this.deps.clock ?? (() => new Date()))()
    const pending = await this.deps.notices.listUnnotified({
      now,
      olderThan: new Date(now.getTime() - (this.deps.graceMs ?? 120_000)),
      limit,
    })
    let enqueued = 0
    for (const action of pending) {
      try {
        const scope = await this.deps.authority.readScope(action.actorAccountId)
        const recipients = scope?.familyId === action.familyId ? scope.adultAccountIds : []
        if (recipients.length === 0)
          this.deps.logger.warn('family_subscription.notice_scope_missing', {
            subscriptionId: action.subscriptionId,
          })
        enqueued += await this.deps.notices.enqueue({
          action,
          recipients,
          reminderDays: action.reminderDays ?? null,
          now,
        })
      } catch {
        // Auth fora: a ação continua sem aviso e volta na próxima varredura.
        this.deps.logger.warn('family_subscription.notice_sweep_pending', {
          subscriptionId: action.subscriptionId,
        })
      }
    }
    return enqueued
  }
}
