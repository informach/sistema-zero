import { randomUUID } from 'node:crypto'
import type { SubscriptionRepository } from '../../domain/ports/subscription-repository.port'
import { ValidationError } from '../../domain/shared/errors'
import type {
  FamilyPauseReturnEvidence,
  FamilyPauseReturnSource,
} from '../../domain/subscription-pause/family-return.port'
import {
  nextPauseReminderAttempt,
  PAUSE_REMINDER_WAIT_MS,
  type PauseReminderLease,
  pauseReminderDecision,
} from '../../domain/subscription-pause/pause-reminder'
import type { PauseReminderRepository } from '../../domain/subscription-pause/pause-reminder.port'
import type { RecoveryMessagingGateway } from '../../domain/subscription-recovery/recovery-messaging.port'
import type { Logger } from '../../infrastructure/logging/logger'

/** Modelo do Messaging (seed `family-pause-reminder`: `nome`, `dias`, `link`). */
export const PAUSE_REMINDER_TEMPLATE_KEY = 'family-pause-reminder'

export type PauseReminderOutcome = 'SENT' | 'SKIPPED' | 'WAITING' | 'RETRY' | 'FAILED'

/**
 * Envia UM lembrete da pausa já tomado pelo worker. Decide no dia (a assinatura terminou e a
 * família não voltou), e a chave de idempotência do Messaging é fixa por assinatura
 * (`pause-reminder:<id>`): repetir depois de uma resposta perdida não manda dois e-mails.
 */
export class SendPauseReminderService {
  private readonly familyLink: string

  constructor(
    private readonly reminders: PauseReminderRepository,
    private readonly subscriptions: Pick<SubscriptionRepository, 'findById'>,
    private readonly familyReturn: FamilyPauseReturnSource | null,
    private readonly messaging: Pick<RecoveryMessagingGateway, 'send'>,
    /** Página da conta da família (a mesma da regularização do público adulto). */
    familyBillingUrl: string,
    private readonly logger: Logger,
    private readonly clock: () => Date = () => new Date(),
  ) {
    // Endereço inválido é erro de configuração: recusa no boot, nunca a cada lembrete.
    this.familyLink = familyAccountLink(familyBillingUrl)
  }

  async process(lease: PauseReminderLease): Promise<PauseReminderOutcome> {
    const { reminder } = lease
    const subscription = await this.subscriptions.findById(reminder.subscriptionId)
    let decision = pauseReminderDecision({
      reminder,
      subscription,
    })
    let evidence: FamilyPauseReturnEvidence | null = null
    if (decision.kind === 'check_return') {
      try {
        if (!this.familyReturn) throw new Error('Fonte ausente.')
        evidence = await this.familyReturn.read({
          purpose: 'family_pause_return_v1',
          operationId: randomUUID(),
          consumerId: reminder.consumerId,
          familyId: decision.scope.familyId,
          sourceOrderId: decision.scope.orderId,
          sourceSubscriptionId: reminder.subscriptionId,
        })
        evidence.assertCurrent()
        decision = pauseReminderDecision({
          reminder,
          subscription,
          familyReturned: evidence.hasFundedBase,
        })
      } catch {
        decision = { kind: 'wait' }
      }
    }
    const log = { subscriptionId: reminder.subscriptionId, consumerId: reminder.consumerId }
    if (decision.kind === 'skip') {
      await this.reminders.markSkipped(lease, decision.reason, this.clock())
      this.logger.info('subscription.pause.reminder_skipped', { ...log, reason: decision.reason })
      return 'SKIPPED'
    }
    if (decision.kind === 'wait' || decision.kind === 'check_return') {
      const now = this.clock()
      await this.reminders.postpone(
        lease,
        new Date(now.getTime() + PAUSE_REMINDER_WAIT_MS),
        false,
        now,
      )
      return 'WAITING'
    }
    const customer = subscription?.customer
    if (!customer) throw new ValidationError('Contato da assinatura indisponível')
    try {
      if (!evidence) throw new Error('Prova ausente.')
      evidence.assertCurrent()
    } catch {
      const now = this.clock()
      await this.reminders.postpone(
        lease,
        new Date(now.getTime() + PAUSE_REMINDER_WAIT_MS),
        false,
        now,
      )
      return 'WAITING'
    }
    try {
      const receipt = await this.messaging.send({
        idempotencyKey: `pause-reminder:${reminder.subscriptionId}`,
        channel: 'email',
        templateKey: PAUSE_REMINDER_TEMPLATE_KEY,
        recipient: { name: customer.name, email: customer.email },
        variables: {
          nome: customer.name,
          dias: String(reminder.days),
          link: this.familyLink,
        },
      })
      if (receipt.status === 'SUPPRESSED' || receipt.status === 'FAILED') {
        await this.reminders.markFailed(lease, this.clock())
        this.logger.warn('subscription.pause.reminder_not_sent', { ...log, status: receipt.status })
        return 'FAILED'
      }
      await this.reminders.markSent(lease, receipt.id, this.clock())
      this.logger.info('subscription.pause.reminder_sent', { ...log, messageId: receipt.id })
      return 'SENT'
    } catch {
      const now = this.clock()
      const attempts = reminder.attempts + 1
      const next = nextPauseReminderAttempt(attempts, now)
      if (!next) {
        await this.reminders.markFailed(lease, now)
        // ERROR = alerta no Sentry: a família pediu o lembrete e ele não saiu. Só ids.
        this.logger.error('subscription.pause.reminder_failed', { ...log, attempts })
        return 'FAILED'
      }
      await this.reminders.postpone(lease, next, true, now)
      this.logger.warn('subscription.pause.reminder_retry', { ...log, attempts })
      return 'RETRY'
    }
  }
}

function familyAccountLink(value: string): string {
  const url = new URL(value)
  if (
    url.username ||
    url.password ||
    (url.protocol !== 'https:' &&
      !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname)))
  )
    throw new ValidationError('Endereço da conta da família inválido')
  return new URL('/conta/compras', url).toString()
}
