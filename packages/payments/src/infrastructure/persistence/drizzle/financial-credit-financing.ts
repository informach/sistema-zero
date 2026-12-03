import { readSubscriptionCycleAccess } from '@sistemazero/core/billing'
import type { FinancialSourceFacts } from '@sistemazero/core/commerce'
import { planChangeCredit } from '@sistemazero/core/family-plan'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sql } from 'drizzle-orm'
import { readPlanChangeCredit } from '../../../domain/payment/plan-change-credit'
import type { Database } from './db'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Financing = NonNullable<FinancialSourceFacts['captures'][number]['financing']>

/** Called under the destination source fence, after the initial native child was verified.
 * The origin row share lock retains this allocation through the destination snapshot commit.
 * Reversal acquires BOTH source fences before any row write, so it cannot invert this order.
 * No account/contact body or unbounded credit history crosses the SQL boundary. */
export async function readInitialCreditFinancing(
  tx: Transaction,
  input: {
    subscriptionId: string
    initialPaymentId: string
    consumerId: string
    metadata: Record<string, unknown>
  },
): Promise<Financing | undefined> {
  const meta = input.metadata
  if (!Object.hasOwn(meta, 'planChangeCreditSource') && !Object.hasOwn(meta, 'planChangeId'))
    return undefined
  const unavailable: Financing = { status: 'unqualified' }
  const source = IdentityUuidSchema.safeParse(meta.planChangeCreditSource)
  if (!source.success || source.data === input.initialPaymentId) return unavailable
  const [row] = await tx.execute<{
    claim: unknown
    source_amount: string
    paid_at: string | null
    cycle: unknown
    owner_matches: boolean
    native_paid: boolean
    price_difference: string | null
    observed_at: string
  }>(sql`
    select case when octet_length((p.metadata->'planChangeCredit')::text)<=8192
      then p.metadata->'planChangeCredit' else null end as claim,
      clock_timestamp()::text as observed_at,
      p.amount_in_cents::text as source_amount, p.paid_at::text as paid_at,
      case when octet_length(p.cycle_access::text)<=2048 then p.cycle_access else null end as cycle,
      (p.consumer_id=s.consumer_id and p.provider=s.provider and p.currency=s.currency
       and p.subscription_id is distinct from s.id
       and p.metadata->'planChangeCredit'->'accountId'=s.metadata->'accountUserId'
       and p.metadata->'planChangeCredit'->'targetLeadId'=s.metadata->'leadId'
       and p.metadata->'planChangeCredit'->'changeId'=s.metadata->'planChangeId'
       and p.metadata->'planChangeCredit'->>'targetIdempotencyKey'=s.idempotency_key) as owner_matches,
      (p.status='PAID' and p.paid_at is not null and p.provider_payment_id is not null
       and exists(select 1 from payments.subscription_paid_cycles c
         where c.subscription_id=p.subscription_id and c.provider_payment_id=p.provider_payment_id)) as native_paid,
      (s.amount_in_cents-(s.first_charge_pricing->>'amountInCents')::bigint)::text as price_difference
    from payments.payments p join payments.subscriptions s on s.id=${input.subscriptionId}::uuid
    where p.id=${source.data}::uuid and s.consumer_id=${input.consumerId}
    for share of p`)
  if (!row?.owner_matches || !row.native_paid || !row.paid_at) return unavailable
  try {
    const claim = readPlanChangeCredit(row.claim),
      cycle = readSubscriptionCycleAccess(row.cycle)
    if (
      !claim ||
      !['EXECUTING', 'UNKNOWN', 'APPLIED'].includes(claim.state) ||
      claim.sourcePaymentId !== source.data ||
      claim.consumerId !== input.consumerId ||
      claim.targetSubscriptionId !== input.subscriptionId ||
      (claim.targetPaymentId !== null && claim.targetPaymentId !== input.initialPaymentId) ||
      (claim.state === 'APPLIED' && claim.targetPaymentId !== input.initialPaymentId) ||
      !claim.executionId ||
      !claim.startedAt ||
      claim.releaseReason !== null ||
      claim.amountInCents !== row.price_difference ||
      claim.sourceAmountInCents !== row.source_amount ||
      !Number.isSafeInteger(Number(row.source_amount)) ||
      cycle?.kind !== 'VERIFIED_PERIOD' ||
      cycle.period.startsAt !== claim.sourcePeriod.startsAt ||
      cycle.period.endsAt !== claim.sourcePeriod.endsAt ||
      Date.parse(row.paid_at) > Date.parse(claim.createdAt) ||
      Date.parse(claim.startedAt) < Date.parse(claim.createdAt) ||
      Date.parse(claim.startedAt) > Date.parse(row.observed_at) ||
      planChangeCredit({
        paidCents: Number(row.source_amount),
        periodStartsAt: cycle.period.startsAt,
        periodEndsAt: cycle.period.endsAt,
        now: new Date(claim.createdAt),
      }).creditCents.toString() !== claim.amountInCents
    )
      return unavailable
    // A warning on the origin forbids NEW effects there. It does not undo this already started,
    // still reserved effect, or erase the actual money received by the destination.
    return {
      status: 'allocated',
      sourcePaymentId: source.data,
      amountInCents: claim.amountInCents,
      allocatedAt: claim.startedAt,
    }
  } catch {
    return unavailable
  }
}
