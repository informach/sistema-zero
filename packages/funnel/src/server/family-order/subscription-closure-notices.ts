import type { AnnualNoticeDeps } from './annual-notices'
import type {
  FamilyBillingParticipantsProof,
  FamilyBillingRecipientSource,
} from './renewal-authority'

export type FamilySubscriptionClosureFact = Readonly<{
  sourceStatus: 'canceled' | 'expired'
  cancellationOrigin: string | null
}>
export type FamilySubscriptionClosureClaim = Readonly<{
  id: string
  familyId: string
  recipientAccountIds: readonly string[] | null
  notifiedAccountIds: readonly string[]
  attempt: number
  leaseToken: string
  leaseUntil: string
}>
export interface FamilySubscriptionClosureNoticeStore {
  claim(now: Date): Promise<readonly FamilySubscriptionClosureClaim[]>
  resolveRecipients(
    claim: FamilySubscriptionClosureClaim,
    proof: FamilyBillingParticipantsProof,
  ): Promise<FamilySubscriptionClosureClaim | null>
  finish(
    claim: FamilySubscriptionClosureClaim,
    notified: readonly string[],
    error: string | null,
  ): Promise<boolean>
}
export type FamilySubscriptionClosureNoticeDeps = Readonly<{
  store: FamilySubscriptionClosureNoticeStore
  billingRecipients: FamilyBillingRecipientSource
  contacts: AnnualNoticeDeps['recipients']
  send(
    input: Parameters<AnnualNoticeDeps['send']>[0],
    key: string,
    timeoutMs: number,
  ): Promise<boolean>
  accountUrl: string
  clock(): Date
  log(event: string, fields: Record<string, unknown>): void
}>

/** Encerramento confirmado pelo Payments; não fabrica pedido, consentimento ou papel financeiro. */
export function createFamilySubscriptionClosureNotices(deps: FamilySubscriptionClosureNoticeDeps) {
  return async () => {
    const opened = deps.clock().getTime(),
      mono = performance.now()
    const claims = await deps.store.claim(new Date(opened))
    const outcomes = await Promise.allSettled(
      claims.map(async (original) => {
        let claim = original,
          notified = [...claim.notifiedAccountIds],
          issue: string | null = null
        const budget = () => {
          const now = deps.clock().getTime(),
            remaining = Math.min(
              Date.parse(claim.leaseUntil) - now,
              120000 - (performance.now() - mono),
            )
          if (
            !Number.isFinite(now) ||
            now < opened ||
            !Number.isFinite(remaining) ||
            remaining <= 0
          )
            throw new Error('Lease do aviso de encerramento vencido')
          return Math.max(1, Math.floor(remaining))
        }
        try {
          budget()
          if (claim.recipientAccountIds === null) {
            const proof = await deps.billingRecipients.capture(claim.familyId)
            budget()
            const resolved = await deps.store.resolveRecipients(claim, proof)
            if (!resolved) return false
            claim = resolved
          }
          const recipients = claim.recipientAccountIds
          if (recipients === null) throw new Error('Destinatários do aviso não conferidos')
          const pending = recipients.filter((id) => !notified.includes(id))
          budget()
          const contacts: Awaited<ReturnType<AnnualNoticeDeps['recipients']>> = pending.length
            ? await deps.contacts(pending)
            : new Map()
          budget()
          for (const accountId of pending) {
            const contact = contacts.get(accountId)
            if (!contact) {
              issue ??= 'recipient_missing'
              continue
            }
            let sent = false
            try {
              sent = await deps.send(
                {
                  channel: 'email',
                  templateKey: 'family-renewal-ended',
                  recipient: { name: contact.firstName, email: contact.email },
                  variables: { nome: contact.firstName, link: deps.accountUrl },
                },
                `family-renewal-ended:${claim.id}:${accountId}`,
                Math.min(10000, budget()),
              )
            } catch {
              sent = false
            }
            budget()
            if (sent) notified = [...notified, accountId]
            else issue ??= 'delivery_failed'
          }
        } catch {
          budget()
          issue ??=
            claim.recipientAccountIds === null ? 'recipients_unavailable' : 'contacts_unavailable'
        }
        budget()
        const persisted = await deps.store.finish(claim, notified, issue)
        if (persisted && issue)
          deps.log('family_order.subscription_closure_notice_failed', {
            operationId: claim.id,
            attempt: claim.attempt,
            issue,
          })
        return persisted
      }),
    )
    const errors = outcomes
      .filter((outcome) => outcome.status === 'rejected')
      .map((outcome) => outcome.reason)
    if (errors.length)
      throw new AggregateError(errors, 'Falha nos avisos de encerramento da renovação')
    return outcomes.filter((outcome) => outcome.status === 'fulfilled' && outcome.value).length
  }
}
