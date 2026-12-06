import { randomUUID } from 'node:crypto'
import {
  FAMILY_SUBSCRIPTION_RULES,
  familyAnnualNoticeDue,
  isFamilyBaseDelivery,
  type PurchasedOfferComponent,
} from '@sistemazero/core/family-commerce'
import { and, eq, isNull, lte, or, sql } from 'drizzle-orm'
import type { Database } from '../../db/client'
import { annualRenewalNotices, annualRenewalNoticeAttempts as attempts } from '../../db/schema'
import type { AnnualNoticeClaim, AnnualNoticeStore } from './annual-notices'

type Reader = Pick<Database, 'execute'>
type Selection = Readonly<{ now: Date; until: Date; limit: number }>

/** A fila só transporta metadados de entregas reais; não há contato nem RPC na TX. */
export function createAnnualNoticeStore(db: Database): AnnualNoticeStore {
  async function eligible(
    reader: Reader,
    { now, until, limit }: Selection,
    lock = false,
    claim?: AnnualNoticeClaim,
  ) {
    if (
      !Number.isFinite(now.getTime()) ||
      !Number.isFinite(until.getTime()) ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 200
    )
      throw new Error('Seleção de avisos inválida.')
    const rows = await reader.execute<{
      order_id: string
      account_id: string
      component_id: string
      ends_at: string
      component: PurchasedOfferComponent
      sent: number[] | null
      notice_days: number
    }>(sql`
    select o.id as order_id,o.account_id,f.component_id,f.period->>'endsAt' as ends_at,c.value as component,due.days as notice_days,
      (select array_agg(n.notice_days) from funil.annual_renewal_notices n where n.order_id=f.order_id and n.component_id=f.component_id) as sent
    from funil.fulfillment_operations f
    join funil.family_orders o on o.id=f.order_id
    join funil.purchased_components pc on pc.order_id=f.order_id and pc.component_id=f.component_id
    cross join lateral jsonb_array_elements(o.snapshot->'components') as c(value)
    cross join lateral (
      select min(days) as days from (values ${sql.join(
        FAMILY_SUBSCRIPTION_RULES.annualNoticeDays.map((days) => sql`(${days}::int)`),
        sql`, `,
      )}) as notices(days)
      where days >= (((f.period->>'endsAt')::timestamptz at time zone 'America/Sao_Paulo')::date-(${now.toISOString()}::timestamptz at time zone 'America/Sao_Paulo')::date)
    ) due
    left join funil.annual_renewal_notice_attempts a on a.order_id=f.order_id and a.component_id=f.component_id and a.notice_days=due.days
    where f.state='completed' and pc.review_reason is null
      ${
        claim
          ? sql`and f.order_id=${claim.orderId}::uuid and f.component_id=${claim.componentId}::uuid
        and o.account_id=${claim.accountId}::uuid and (f.period->>'endsAt')::timestamptz=${claim.periodEnd}::timestamptz
        and due.days=${claim.noticeDays}`
          : sql``
      }
      and c.value->>'id'=f.component_id::text
      and c.value->'duration'->>'kind'='calendar_months' and c.value->'duration'->>'months'='12'
      and c.value->'delivery'->>'kind'='resource_access'
      and c.value->'delivery'->>'profileCapacity' is not null
      and c.value->'delivery'->'resources' @> '[{"kind":"journey","audience":"kids"}]'::jsonb
      and not c.value->'delivery'->'resources' @> '[{"kind":"activity_library"}]'::jsonb
      and f.period->>'endsAt' is not null
      and (f.period->>'endsAt')::timestamptz>${now.toISOString()}::timestamptz
      and (f.period->>'endsAt')::timestamptz<=${until.toISOString()}::timestamptz
      and ((f.period->>'endsAt')::timestamptz at time zone 'America/Sao_Paulo')::date>(${now.toISOString()}::timestamptz at time zone 'America/Sao_Paulo')::date
      and due.days is not null
      -- Pedido pendente segura apenas a própria base; sourceId/role ligam o corte
      -- confirmado pelo Members à fonte da entrega, independente do estorno.
      and not exists (
        select 1 from funil.component_early_exits e
        where e.family_id=o.family_id and (
          (e.state='requested' and e.order_id=f.order_id and e.component_id=f.component_id)
          or (e.state in ('completed','refunding','needs_review') and e.ends_at<=${now.toISOString()}::timestamptz
            and f.receipt->>'status'='completed' and f.receipt->>'operationId'=f.id::text
            and f.receipt->'source'->>'kind'='purchase'
            and exists (select 1 from jsonb_array_elements(e.lines) as line(value)
              where line.value->>'role'='base' and line.value->>'sourceId'=f.receipt->'source'->>'id'
                and (line.value->>'orderId' is null or line.value->>'orderId'=f.order_id::text)
                and (line.value->>'componentId' is null or line.value->>'componentId'=f.component_id::text)))
        )
      )
      and not exists(select 1 from funil.annual_renewal_notices n where n.order_id=f.order_id and n.component_id=f.component_id and n.notice_days<=due.days)
      and not exists(select 1 from funil.family_orders r join funil.purchased_components rc on rc.order_id=r.id cross join lateral jsonb_array_elements(r.snapshot->'components') rv(value)
        where r.family_id=o.family_id and rc.funding_state='funded' and rv.value->>'id'=rc.component_id::text and rv.value->'acquisition'->>'kind'='renew_license'
        and (rv.value->'acquisition'->>'acquiredStartsAt')::timestamptz=(f.period->>'endsAt')::timestamptz)
      and ${
        claim
          ? sql`(a.lease_token=${claim.leaseToken}::uuid and a.attempts=${claim.attempt}
        and a.period_ends_at=${claim.periodEnd}::timestamptz and a.lease_until=${claim.leaseUntil}::timestamptz
        and a.lease_until>${now.toISOString()}::timestamptz and a.last_attempt_at<=${now.toISOString()}::timestamptz
        and a.last_outcome is null)`
          : sql`(a.order_id is null or (a.last_outcome is distinct from 'sent' and a.next_attempt_at<=${now.toISOString()}::timestamptz and (a.lease_until is null or a.lease_until<=${now.toISOString()}::timestamptz)))`
      }
    order by a.last_attempt_at asc nulls first,(f.period->>'endsAt')::timestamptz,f.order_id,f.component_id
    limit ${limit} ${lock ? sql`for update of pc skip locked` : sql``}`)
    const seen = new Set<string>()
    return [...rows].flatMap((row) => {
      const key = `${row.order_id}:${row.component_id}`
      if (seen.has(key) || !isFamilyBaseDelivery(row.component.delivery)) return []
      seen.add(key)
      const periodEnd = new Date(row.ends_at).toISOString(),
        sentDays = (row.sent ?? []).map(Number),
        noticeDays = familyAnnualNoticeDue({ periodEnd, now, sent: sentDays })
      if (noticeDays === null || noticeDays !== Number(row.notice_days))
        throw new Error('Regra civil de aviso divergente.')
      return [
        {
          orderId: row.order_id,
          componentId: row.component_id,
          accountId: row.account_id,
          periodEnd,
          sentDays,
          noticeDays,
        },
      ]
    })
  }
  return {
    candidates: (input) => eligible(db, input),
    async current(claim, now) {
      const rows = await eligible(
        db,
        { now, until: new Date(claim.periodEnd), limit: 1 },
        false,
        claim,
      )
      return rows.length === 1
    },
    async claim(input) {
      if (!Number.isSafeInteger(input.leaseMs) || input.leaseMs <= 0 || input.leaseMs > 10 * 60_000)
        throw new Error('Lease de aviso inválida.')
      return db.transaction(async (tx) => {
        const rows = await eligible(tx, input, true),
          claimed: AnnualNoticeClaim[] = []
        for (const row of rows) {
          const leaseToken = randomUUID(),
            leaseUntil = new Date(input.now.getTime() + input.leaseMs)
          const [accepted] = await tx
            .insert(attempts)
            .values({
              orderId: row.orderId,
              componentId: row.componentId,
              noticeDays: row.noticeDays,
              periodEndsAt: new Date(row.periodEnd),
              attempts: 1,
              lastAttemptAt: input.now,
              nextAttemptAt: leaseUntil,
              leaseToken,
              leaseUntil,
              lastOutcome: null,
            })
            .onConflictDoUpdate({
              target: [attempts.orderId, attempts.componentId, attempts.noticeDays],
              set: {
                periodEndsAt: new Date(row.periodEnd),
                attempts: sql`least(${attempts.attempts},2147483646)+1`,
                lastAttemptAt: input.now,
                nextAttemptAt: leaseUntil,
                leaseToken,
                leaseUntil,
                lastOutcome: null,
              },
              setWhere: and(
                sql`${attempts.lastOutcome} is distinct from 'sent'`,
                lte(attempts.nextAttemptAt, input.now),
                or(isNull(attempts.leaseUntil), lte(attempts.leaseUntil, input.now)),
              ),
            })
            .returning()
          if (accepted)
            claimed.push({
              ...row,
              leaseToken,
              leaseUntil: leaseUntil.toISOString(),
              attempt: accepted.attempts,
            })
        }
        return claimed
      })
    },
    async finish(claim, result) {
      const at = result.at.getTime()
      if (
        !Number.isFinite(at) ||
        !Number.isFinite(Date.parse(claim.periodEnd)) ||
        ('retryAt' in result &&
          (!Number.isFinite(result.retryAt.getTime()) || result.retryAt.getTime() < at))
      )
        throw new Error('Prazo de conclusão inválido.')
      return db.transaction(async (tx) => {
        const key = and(
          eq(attempts.orderId, claim.orderId),
          eq(attempts.componentId, claim.componentId),
          eq(attempts.noticeDays, claim.noticeDays),
        )
        const [row] = await tx.select().from(attempts).where(key).for('update')
        if (
          !row ||
          row.leaseToken !== claim.leaseToken ||
          row.attempts !== claim.attempt ||
          row.periodEndsAt.getTime() !== Date.parse(claim.periodEnd) ||
          row.leaseUntil?.getTime() !== Date.parse(claim.leaseUntil)
        )
          return false
        const receiptKey = and(
          eq(annualRenewalNotices.orderId, claim.orderId),
          eq(annualRenewalNotices.componentId, claim.componentId),
          eq(annualRenewalNotices.noticeDays, claim.noticeDays),
        )
        if (row.lastOutcome === 'sent') {
          const [receipt] = await tx.select().from(annualRenewalNotices).where(receiptKey)
          return (
            result.outcome === 'sent' &&
            receipt?.periodEndsAt.getTime() === row.periodEndsAt.getTime()
          )
        }
        if (at < row.lastAttemptAt.getTime() || !row.leaseUntil || row.leaseUntil.getTime() <= at)
          return false
        if (result.outcome === 'sent') {
          await tx
            .insert(annualRenewalNotices)
            .values({
              orderId: claim.orderId,
              componentId: claim.componentId,
              noticeDays: claim.noticeDays,
              periodEndsAt: row.periodEndsAt,
              sentAt: result.at,
            })
            .onConflictDoNothing()
          const [receipt] = await tx.select().from(annualRenewalNotices).where(receiptKey)
          if (!receipt || receipt.periodEndsAt.getTime() !== row.periodEndsAt.getTime())
            throw new Error('Recibo de aviso divergente.')
          await tx
            .update(attempts)
            .set({ lastOutcome: 'sent', nextAttemptAt: result.at })
            .where(key)
        } else {
          await tx
            .update(attempts)
            .set({ lastOutcome: result.outcome, nextAttemptAt: result.retryAt, leaseUntil: null })
            .where(key)
        }
        return true
      })
    },
  }
}
