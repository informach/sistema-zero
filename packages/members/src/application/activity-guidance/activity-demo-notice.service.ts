import {
  ActivityDemoNoticeRequestSchema,
  DEMO_RETENTION_NOTICE_PURPOSE,
} from '@sistemazero/core/activity-demo-notice'
import {
  DEMO_NOTICE_POLICY,
  DemoNoticeRecordSchema,
  DemoNoticeWindow,
  normalizeDemoNoticeRecipient,
} from '../../domain/activity-demos/notice'
import type {
  DemoNoticeMessaging,
  DemoNoticeRecipientSource,
} from '../../domain/ports/activity-demo-notice.port'
import {
  demoNoticeId,
  demoRetentionEnd,
} from '../../infrastructure/persistence/drizzle/activity-demo-continuity'
import type { DrizzleActivityDemoNoticeRepository } from '../../infrastructure/persistence/drizzle/activity-demo-notice.repository'

/** Reuses Messaging's native queue/idempotency/worker; acceptance is never delivery. */
export class ActivityDemoNoticeService {
  private cursor: string | undefined
  constructor(
    private readonly deps: {
      repository: DrizzleActivityDemoNoticeRepository
      recipient: DemoNoticeRecipientSource
      messaging: DemoNoticeMessaging
      clock: () => Date
      appUrl: string
      retireEligibleDemo: (demoId: string) => Promise<unknown>
    },
  ) {}

  async runCycle(limit = 50) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new Error('DEMO_NOTICE_BATCH')
    const page = await this.deps.repository.candidates(this.cursor, limit)
    const result = { examined: 0, accepted: 0, delivered: 0, deferred: 0 }
    for (const { id } of page) {
      this.cursor = id
      result.examined++
      try {
        const window = new DemoNoticeWindow(this.deps.clock)
        const facts = await this.deps.repository.inspect(id, window)
        if (
          facts?.state === 'ended' &&
          facts.noticeState === 'notified' &&
          facts.cleanupNotBefore &&
          this.deps.clock().getTime() >= Date.parse(facts.cleanupNotBefore)
        ) {
          await this.deps.retireEligibleDemo(id)
          continue
        }
        if (
          facts?.state !== 'ended' ||
          !facts.lastCoverageEnd ||
          !facts.retentionEligibleAt ||
          facts.noticeState === 'notified' ||
          this.deps.clock().getTime() <
            Date.parse(demoRetentionEnd(Date.parse(facts.lastCoverageEnd), 11))
        )
          continue
        const request = ActivityDemoNoticeRequestSchema.parse({
          purpose: DEMO_RETENTION_NOTICE_PURPOSE,
          operationId: demoNoticeId(facts),
          accountId: facts.accountId,
          demoId: id,
          coverageEndedAt: facts.lastCoverageEnd,
          retentionEligibleAt: facts.retentionEligibleAt,
        })
        const existing = await this.deps.repository.load(
          facts.accountId,
          request.operationId,
          window,
        )
        // Status recovery never sends again and does not redirect an old message to a new email.
        if (existing) {
          const found = await this.deps.messaging.lookup(existing, window)
          if (found) {
            const deliveredAt = ['DELIVERED', 'READ'].includes(found.status)
              ? found.deliveredAt
              : null
            const observed = await this.deps.repository.observe(
              existing,
              found.id,
              deliveredAt,
              window,
            )
            if (observed.status === 'delivered') result.delivered++
            else result.accepted++
            continue
          }
        }
        const recipient = await this.deps.recipient.read(request, window)
        if (recipient.state !== 'resolved') {
          result.deferred++
          continue
        }
        const canonicalRecipient = normalizeDemoNoticeRecipient(recipient.recipient)
        if (
          existing &&
          (existing.accountCreatedAt !== recipient.accountCreatedAt ||
            existing.recipient.email !== canonicalRecipient.email)
        ) {
          result.deferred++
          continue
        }
        const format = (instant: string) =>
          new Date(instant).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
        const proposed =
          existing ??
          DemoNoticeRecordSchema.parse({
            version: 1,
            policy: DEMO_NOTICE_POLICY,
            request,
            accountCreatedAt: recipient.accountCreatedAt,
            recipient: canonicalRecipient,
            variables: {
              nome: canonicalRecipient.name,
              dataFim: format(facts.lastCoverageEnd),
              dataLimite: format(facts.retentionEligibleAt),
              link: new URL('/aprender/bibliotecas', this.deps.appUrl).toString(),
            },
            status: 'prepared',
            messageId: null,
            deliveredAt: null,
          })
        const prepared = await this.deps.repository.prepare(proposed, window)
        // Recheck factual source/account after preparation, immediately before network, outside locks.
        const rechecked = await this.deps.repository.inspect(id, window)
        if (
          rechecked?.state !== 'ended' ||
          rechecked.lastCoverageEnd !== request.coverageEndedAt ||
          rechecked.retentionEligibleAt !== request.retentionEligibleAt
        ) {
          result.deferred++
          continue
        }
        const message = await this.deps.messaging.accept(prepared, window)
        const deliveredAt = ['DELIVERED', 'READ'].includes(message.status)
          ? message.deliveredAt
          : null
        const observed = await this.deps.repository.observe(
          prepared,
          message.id,
          deliveredAt,
          window,
        )
        if (observed.status === 'delivered') result.delivered++
        else result.accepted++
      } catch {
        // The exact prepared command remains durable after an unknown ACK; no false delivery.
        result.deferred++
      }
    }
    if (page.length < limit) this.cursor = undefined
    return result
  }
}
