import {
  FamilyOwnedRenewalPageSchema,
  type FamilyOwnedRenewalQuery,
  FamilyOwnedRenewalQuerySchema,
  type FamilyRenewalCancelRequest,
  FamilyRenewalCancelRequestSchema,
  type FamilyRenewalCursor,
  type FamilyRenewalExecution,
  type FamilyRenewalFactsRequest,
  type FamilyRenewalFactsResponse,
  type FamilyRenewalFamiliesPage,
  type FamilyRenewalFamiliesQuery,
  FamilyRenewalFamiliesQuerySchema,
  type FamilyRenewalPageRequest,
  FamilyRenewalPageRequestSchema,
  FamilyRenewalPageSchema,
  type FamilyRenewalReceipt,
  type FamilyRenewalTarget,
  sameFamilyRenewalTarget,
} from '@sistemazero/core/commerce/family-renewal'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import type { AnnualNoticeDeps } from './annual-notices'
import { OrderDependencyUnavailableError } from './ports'
import {
  CurrentFamilyRenewalAuthority,
  type FamilyBillingRecipientSource,
  type FamilyRenewalFamilySource,
} from './renewal-authority'

export const FAMILY_RENEWAL_REQUESTED_TEMPLATE = 'family-renewal-cancellation-requested'
const CONFIRMATION_ALERT_MS = 30 * 60_000
export type FamilyRenewalCandidate = Readonly<{
  familyId: string
  target: FamilyRenewalTarget
  label: string
  paidUntil: string | null
  requestState: FamilyRenewalReceipt['state'] | null
  pauseAvailable?: boolean
}>
export type FamilyRenewalClaim = Readonly<{
  receipt: FamilyRenewalReceipt
  actorId: string
  recipientAccountIds: readonly string[]
  notifiedAccountIds: readonly string[]
  attempt: number
  leaseToken: string
  leaseUntil: string
}>
export interface FamilyRenewalStore {
  ownsContract(
    familyId: string,
    target: FamilyRenewalTarget,
    account: CurrentFamilyAccountAuthority,
  ): Promise<boolean>
  listOwned(
    input: FamilyOwnedRenewalQuery,
    account: CurrentFamilyAccountAuthority,
  ): Promise<
    Readonly<{ items: readonly FamilyRenewalCandidate[]; nextCursor: FamilyRenewalCursor | null }>
  >
  list(
    input: FamilyRenewalPageRequest,
    authority: CurrentFamilyRenewalAuthority,
  ): Promise<
    Readonly<{ items: readonly FamilyRenewalCandidate[]; nextCursor: FamilyRenewalCursor | null }>
  >
  request(
    input: FamilyRenewalCancelRequest,
    authority: CurrentFamilyRenewalAuthority,
  ): Promise<FamilyRenewalReceipt>
  claim(now: Date, limit: number, leaseMs: number): Promise<readonly FamilyRenewalClaim[]>
  finish(
    claim: FamilyRenewalClaim,
    result: Readonly<{
      state: FamilyRenewalReceipt['state']
      completedAt: string | null
      notifiedAccountIds: readonly string[]
      lastError: string | null
      retryAt: Date | null
    }>,
    at: Date,
  ): Promise<boolean>
}
export interface FamilyRenewalPayments {
  read(
    input: FamilyRenewalFactsRequest,
    authority: CurrentFamilyAccountAuthority,
  ): Promise<FamilyRenewalFactsResponse>
  cancel(
    input: FamilyRenewalExecution,
    timeoutMs: number,
  ): Promise<'completed' | 'pending' | 'needs_review'>
}
export interface FamilyRenewalDirectorySource {
  read(
    accountId: string,
    input: FamilyRenewalFamiliesQuery,
    session: CurrentFamilyAccountAuthority,
  ): Promise<FamilyRenewalFamiliesPage>
}
export type FamilyRenewalDeps = Readonly<{
  store: FamilyRenewalStore
  family: FamilyRenewalFamilySource
  billingRecipients: FamilyBillingRecipientSource
  directory: FamilyRenewalDirectorySource
  payments: FamilyRenewalPayments
  recipients: AnnualNoticeDeps['recipients']
  send(
    input: Parameters<AnnualNoticeDeps['send']>[0],
    key: string,
    timeoutMs: number,
  ): Promise<boolean>
  accountUrl: string
  clock(): Date
  log(message: string, meta: Record<string, unknown>): void
}>
const unavailable = () =>
  new OrderDependencyUnavailableError(
    'payments',
    'Não foi possível conferir a renovação do pacote.',
  )

function renewalContractViews(
  items: readonly FamilyRenewalCandidate[],
  facts: FamilyRenewalFactsResponse,
) {
  if (facts.facts.length !== items.length) throw unavailable()
  return items.map((item, index) => {
    const fact = facts.facts[index]
    if (fact?.resolution !== 'found' || !sameFamilyRenewalTarget(fact.target, item.target))
      throw unavailable()
    const status =
      fact.status === 'canceled' || fact.status === 'expired'
        ? fact.status
        : item.requestState === 'needs_review'
          ? 'needs_review'
          : item.requestState === 'requested'
            ? 'cancellation_pending'
            : fact.status
    return {
      familyId: item.familyId,
      contract: {
        target: item.target,
        label: item.label,
        paidUntil: item.paidUntil,
        status,
        pauseAvailable: item.pauseAvailable === true && status === 'renewing',
      },
    }
  })
}

export function createFamilyRenewals(deps: FamilyRenewalDeps) {
  return {
    async ownedForAccount(accountId: string, raw: unknown, session: CurrentFamilyAccountAuthority) {
      session.assertAccount(accountId)
      session.assertFor('renewal-owned-contracts', raw)
      const input = FamilyOwnedRenewalQuerySchema.parse(raw)
      const page = await deps.store.listOwned(input, session)
      session.assertAccount(accountId)
      if (!page.items.length)
        return FamilyOwnedRenewalPageSchema.parse({ items: [], nextCursor: page.nextCursor })
      const facts = await deps.payments.read(
        {
          purpose: 'family_renewal_multi_family_facts_v1',
          contracts: page.items.map((item) => ({ familyId: item.familyId, target: item.target })),
        },
        session,
      )
      session.assertAccount(accountId)
      return FamilyOwnedRenewalPageSchema.parse({
        items: renewalContractViews(page.items, facts).map((item) => ({
          ...item.contract,
          familyId: item.familyId,
        })),
        nextCursor: page.nextCursor,
      })
    },
    async familiesForAccount(
      accountId: string,
      raw: unknown,
      session: CurrentFamilyAccountAuthority,
    ) {
      session.assertAccount(accountId)
      session.assertFor('renewal-families', raw)
      const input = FamilyRenewalFamiliesQuerySchema.parse(raw)
      const result = await deps.directory.read(accountId, input, session)
      session.assertCurrent()
      return result
    },
    async listForAccount(accountId: string, raw: unknown, session: CurrentFamilyAccountAuthority) {
      session.assertFor('renewal-contracts', raw)
      const input = FamilyRenewalPageRequestSchema.parse(raw)
      const authority = await CurrentFamilyRenewalAuthority.capture(
        deps.family,
        session,
        accountId,
        input.familyId,
      )
      const page = await deps.store.list(input, authority)
      if (!page.items.length) {
        authority.assertFor(input.familyId)
        return FamilyRenewalPageSchema.parse({
          familyId: input.familyId,
          items: [],
          nextCursor: page.nextCursor,
        })
      }
      const facts = await deps.payments.read(
        {
          purpose: 'family_renewal_facts_v1',
          familyId: input.familyId,
          targets: page.items.map((item) => item.target),
        },
        session,
      )
      authority.assertFor(input.familyId)
      const items = renewalContractViews(page.items, facts).map((item) => item.contract)
      return FamilyRenewalPageSchema.parse({
        familyId: input.familyId,
        items,
        nextCursor: page.nextCursor,
      })
    },
    async cancelForAccount(
      accountId: string,
      raw: unknown,
      session: CurrentFamilyAccountAuthority,
    ) {
      session.assertAccount(accountId)
      session.assertFor('renewal-cancel', raw)
      session.requireRecentAuthentication()
      const input = FamilyRenewalCancelRequestSchema.parse(raw)
      const originalPurchaser = await deps.store.ownsContract(input.familyId, input.target, session)
      const authority = originalPurchaser
        ? await CurrentFamilyRenewalAuthority.captureOriginalPurchaser(
            deps.billingRecipients,
            session,
            accountId,
            input.familyId,
            input.target,
          )
        : await CurrentFamilyRenewalAuthority.capture(
            deps.family,
            session,
            accountId,
            input.familyId,
          )
      return deps.store.request(input, authority)
    },
    async cycle() {
      const started = deps.clock().getTime(),
        mono = performance.now()
      const claims = await deps.store.claim(new Date(started), 4, 120_000)
      if (!claims.length) return 0
      const pendingRecipients = [
        ...new Set(
          claims.flatMap((claim) =>
            claim.recipientAccountIds.filter((id) => !claim.notifiedAccountIds.includes(id)),
          ),
        ),
      ]
      let contacts: Awaited<ReturnType<AnnualNoticeDeps['recipients']>> = new Map()
      let contactsUnavailable = false
      if (pendingRecipients.length) {
        try {
          contacts = await deps.recipients(pendingRecipients)
        } catch {
          contactsUnavailable = true
          deps.log('family_order.renewal_contacts_unavailable', { count: pendingRecipients.length })
        }
      }
      const outcomes = await Promise.allSettled(
        claims.map(async (claim) => {
          const budget = () => {
            const now = deps.clock().getTime(),
              remaining = Math.min(
                Date.parse(claim.leaseUntil) - now,
                120_000 - (performance.now() - mono),
              )
            if (
              !Number.isFinite(now) ||
              now < started ||
              !Number.isFinite(remaining) ||
              remaining <= 0
            )
              throw unavailable()
            return Math.max(1, Math.floor(remaining))
          }
          budget()
          let state = claim.receipt.state,
            completedAt = claim.receipt.completedAt,
            lastError: string | null = null
          if (state === 'requested') {
            try {
              const result = await deps.payments.cancel(
                {
                  purpose: 'family_renewal_cancel_v1',
                  operationId: claim.receipt.operationId,
                  familyId: claim.receipt.familyId,
                  actorId: claim.actorId,
                  target: claim.receipt.target,
                  ...(claim.receipt.reminderDays
                    ? { reminderDays: claim.receipt.reminderDays }
                    : {}),
                },
                Math.min(20_000, budget()),
              )
              budget()
              if (result === 'completed') {
                state = 'canceled'
                completedAt = deps.clock().toISOString()
              } else if (result === 'needs_review') {
                state = 'needs_review'
                lastError = 'contract_refused'
              } else lastError = 'cancellation_pending'
            } catch {
              budget()
              lastError = 'cancellation_unavailable'
            }
          }
          const notified = new Set(claim.notifiedAccountIds)
          for (const accountId of claim.recipientAccountIds) {
            if (notified.has(accountId)) continue
            budget()
            const recipient = contacts.get(accountId)
            if (!recipient) {
              lastError ??= contactsUnavailable ? 'contacts_unavailable' : 'recipient_missing'
              continue
            }
            let sent = false
            try {
              sent = await deps.send(
                {
                  channel: 'email',
                  templateKey: FAMILY_RENEWAL_REQUESTED_TEMPLATE,
                  recipient: { name: recipient.firstName, email: recipient.email },
                  variables: { nome: recipient.firstName, link: deps.accountUrl },
                },
                `family-renewal-request:${claim.receipt.operationId}:${accountId}`,
                Math.min(10_000, budget()),
              )
            } catch {
              sent = false
            }
            budget()
            if (sent) notified.add(accountId)
            else lastError ??= 'delivery_failed'
          }
          const at = deps.clock()
          budget()
          const pending =
            state === 'requested' || notified.size !== claim.recipientAccountIds.length
          const retryAt = pending
            ? new Date(
                at.getTime() + Math.min(60_000 * 2 ** Math.min(claim.attempt - 1, 5), 30 * 60_000),
              )
            : null
          const persisted = await deps.store.finish(
            claim,
            { state, completedAt, notifiedAccountIds: [...notified].sort(), lastError, retryAt },
            at,
          )
          if (persisted) {
            const context = {
              operationId: claim.receipt.operationId,
              familyId: claim.receipt.familyId,
              attempt: claim.attempt,
            }
            if (state === 'needs_review' && claim.receipt.state !== 'needs_review')
              deps.log('family_order.renewal_needs_review_error', context)
            if (
              state === 'requested' &&
              at.getTime() - Date.parse(claim.receipt.requestedAt) >= CONFIRMATION_ALERT_MS
            )
              deps.log('family_order.renewal_confirmation_failed', context)
          }
          return persisted
        }),
      )
      let settled = 0
      const errors: unknown[] = []
      for (let index = 0; index < outcomes.length; index++) {
        const outcome = outcomes[index]
        if (outcome?.status === 'fulfilled') {
          if (outcome.value) settled++
        } else if (outcome?.status === 'rejected') {
          errors.push(outcome.reason)
          deps.log('family_order.renewal_attempt_failed', {
            operationId: claims[index]?.receipt.operationId,
          })
        }
      }
      if (errors.length)
        throw new AggregateError(errors, 'Falha na retomada da renovação familiar.')
      return settled
    },
  }
}
export type FamilyRenewals = ReturnType<typeof createFamilyRenewals>
