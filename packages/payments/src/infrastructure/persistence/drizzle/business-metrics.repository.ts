import type {
  BusinessStats,
  CancellationOriginKey,
  ExitReason,
  MetricsExclusionInput,
  MetricsExclusionView,
} from '@sistemazero/core/business-metrics'
import { and, desc, eq, isNull, type SQL, sql } from 'drizzle-orm'
import { attributedCourseCreditCount } from '../../../domain/business-metrics/credit-attribution'
import type {
  BusinessMetricsPerson,
  BusinessMetricsRepository,
} from '../../../domain/ports/business-metrics.port'
import type { Database } from './db'
import {
  creditApplications,
  metricsExclusions,
  payments,
  subscriptionCancellationAudit,
  subscriptionExitReasons,
  subscriptionPaidCycles,
  subscriptionRecoveryCases,
  subscriptions,
} from './schema'
import { assertRefundProjectionValid, settledRefundsSql } from './settled-refunds.sql'

const SP = 'America/Sao_Paulo'
const DAY = 86_400_000

function isUniqueViolation(error: unknown): boolean {
  const code = (value: unknown) =>
    value && typeof value === 'object' && 'code' in value ? String(value.code) : null
  return (
    code(error) === '23505' ||
    code(error && typeof error === 'object' && 'cause' in error ? error.cause : null) === '23505'
  )
}

/** Conta de teste ativa que casa com a assinatura `s` (pela conta ou pelo e-mail). */
const subscriptionIsReal = sql`not exists (
  select 1 from ${metricsExclusions} x where x.removed_at is null and (
    (x.account_user_id is not null and x.account_user_id::text = s.metadata->>'accountUserId')
    or (x.email is not null and x.email = lower(s.customer->>'email'))))`

/** Conta de teste ativa que casa com o pagamento `p`. */
const paymentIsReal = sql`not exists (
  select 1 from ${metricsExclusions} x where x.removed_at is null and (
    (x.account_user_id is not null and x.account_user_id::text = p.metadata->>'accountUserId')
    or (x.email is not null and x.email = lower(p.customer->>'email'))))`

function textList(values: readonly string[]): SQL {
  return sql.join(
    values.map((value) => sql`${value}`),
    sql`, `,
  )
}

/** Os 12 meses mais recentes (em São Paulo), o mais antigo primeiro, como "AAAA-MM". */
function monthKeys(now: Date): string[] {
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: SP,
    year: 'numeric',
    month: '2-digit',
  }).format(now)
  const [year, month] = today.split('-').map(Number) as [number, number]
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(year, month - 1 - (11 - index), 1))
    return date.toISOString().slice(0, 7)
  })
}

/**
 * As leituras de negócio do Payments (melhoria do admin, Lote 12) e as contas de teste. Toda
 * leitura daqui exclui as contas de teste ativas, pela conta ou pelo e-mail.
 */
export class DrizzleBusinessMetricsRepository implements BusinessMetricsRepository {
  constructor(private readonly db: Database) {}

  async listExclusions(): Promise<MetricsExclusionView[]> {
    const rows = await this.db
      .select()
      .from(metricsExclusions)
      .where(isNull(metricsExclusions.removedAt))
      .orderBy(desc(metricsExclusions.markedAt))
    return rows.map((row) => ({
      id: row.id,
      accountUserId: row.accountUserId,
      email: row.email,
      reason: row.reason,
      markedBy: { userId: row.markedByUserId, name: row.markedByName },
      markedAt: row.markedAt.toISOString(),
    }))
  }

  /** `null` quando a conta ou o e-mail já está marcado. */
  async addExclusion(
    input: MetricsExclusionInput,
    by: BusinessMetricsPerson,
    now: Date,
  ): Promise<MetricsExclusionView | null> {
    try {
      const [row] = await this.db
        .insert(metricsExclusions)
        .values({
          accountUserId: input.accountUserId,
          email: input.email,
          reason: input.reason,
          markedByUserId: by.userId,
          markedByName: by.name,
          markedAt: now,
        })
        .returning()
      if (!row) throw new Error('metrics exclusion insert returned no row')
      return {
        id: row.id,
        accountUserId: row.accountUserId,
        email: row.email,
        reason: row.reason,
        markedBy: { userId: row.markedByUserId, name: row.markedByName },
        markedAt: row.markedAt.toISOString(),
      }
    } catch (error) {
      if (isUniqueViolation(error)) return null
      throw error
    }
  }

  async removeExclusion(id: string, by: string, now: Date): Promise<boolean> {
    const rows = await this.db
      .update(metricsExclusions)
      .set({ removedAt: now, removedByUserId: by })
      .where(and(eq(metricsExclusions.id, id), isNull(metricsExclusions.removedAt)))
      .returning({ id: metricsExclusions.id })
    return rows.length > 0
  }

  /** O motivo da saída escolhido pela família (o último vale). */
  async recordExitReason(
    subscriptionId: string,
    reason: ExitReason,
    actorId: string,
    now: Date,
  ): Promise<void> {
    await this.db
      .insert(subscriptionExitReasons)
      .values({ subscriptionId, reason, actorId, recordedAt: now })
      .onConflictDoUpdate({
        target: subscriptionExitReasons.subscriptionId,
        set: { reason, actorId, recordedAt: now },
      })
  }

  async businessStats(input: {
    from: Date
    to: Date
    now: Date
    prepaidOfferIds: readonly string[]
  }): Promise<BusinessStats> {
    const from = sql`${input.from.toISOString()}::timestamptz`
    const to = sql`${input.to.toISOString()}::timestamptz`
    const yearAgo = sql`${new Date(input.now.getTime() - 365 * DAY).toISOString()}::timestamptz`
    const months = monthKeys(input.now)
    const cohortStart = sql`(${`${months[0]}-01`}::date::timestamp at time zone ${SP})`
    const prepaid = input.prepaidOfferIds
    const notPrepaid = prepaid.length
      ? sql`and (p.metadata->>'offerId' is null or p.metadata->>'offerId' not in (${textList(prepaid)}))`
      : sql``

    const [
      excluded,
      distinctFamilies,
      activeRows,
      prepaidRows,
      cohortRows,
      exitRows,
      chargeRows,
      recoveryRows,
      oneTimeRows,
    ] = await Promise.all([
      this.db.execute<{ count: number }>(
        sql`select count(*)::int as count from ${metricsExclusions} where removed_at is null`,
      ),
      // Cada família uma vez só: assinatura ativa e plano pago à vista pelo mesmo e-mail (ou pela
      // conta, quando a assinatura não tem e-mail) contam como uma.
      this.db.execute<{ families: number }>(sql`
          select count(distinct key)::int as families from (
            select coalesce(lower(s.customer->>'email'), s.metadata->>'accountUserId', s.id::text) as key
            from ${subscriptions} s
            where s.status = 'ACTIVE' and ${subscriptionIsReal}
            ${
              prepaid.length === 0
                ? sql``
                : sql`union
            select lower(p.customer->>'email') as key
            from ${payments} p
            where p.subscription_id is null and p.status = 'PAID' and p.paid_at >= ${yearAgo}
              and p.metadata->>'offerId' in (${textList(prepaid)}) and ${paymentIsReal}`
            }
          ) as families`),
      this.db.execute<{
        offerId: string | null
        intervalMonths: number
        families: number
        monthly: string
      }>(sql`
          select s.metadata->>'offerId' as "offerId", s.interval_months as "intervalMonths",
            count(distinct coalesce(s.metadata->>'accountUserId', lower(s.customer->>'email'), s.id::text))::int
              as families,
            round(coalesce(sum(s.amount_in_cents), 0)::numeric / greatest(s.interval_months, 1))::bigint
              as monthly
          from ${subscriptions} s
          where s.status = 'ACTIVE' and ${subscriptionIsReal}
          group by 1, 2 order by families desc`),
      prepaid.length === 0
        ? Promise.resolve([])
        : this.db.execute<{
            offerId: string
            families: number
            monthly: string
            invalid: boolean
          }>(sql`
          select p.metadata->>'offerId' as "offerId",
            count(distinct lower(p.customer->>'email'))::int as families,
            -- Aproximação líquida de caixa por mês; não é reconhecimento contábil ou direito.
            (coalesce(sum(p.amount_in_cents-refunds.settled), 0) / 12)::bigint as monthly,
            coalesce(bool_or(not refunds.valid),false) as invalid
          from ${payments} p cross join lateral ${settledRefundsSql(sql.raw('p'))} refunds
          where p.subscription_id is null and p.status = 'PAID' and p.paid_at >= ${yearAgo}
            and p.metadata->>'offerId' in (${textList(prepaid)}) and ${paymentIsReal}
          group by 1`),
      this.db.execute<{ month: string; started: number; active: number; canceled: number }>(sql`
          select to_char(date_trunc('month', s.created_at at time zone ${SP}), 'YYYY-MM') as month,
            count(*)::int as started,
            count(*) filter (where s.status = 'ACTIVE')::int as active,
            count(*) filter (where s.status in ('CANCELED', 'EXPIRED'))::int as canceled
          from ${subscriptions} s
          where s.created_at >= ${cohortStart} and ${subscriptionIsReal}
            and exists (select 1 from ${subscriptionPaidCycles} c where c.subscription_id = s.id)
          group by 1`),
      // O motivo conta só quando quem cancelou foi a família: a assinatura que ela tentou
      // cancelar e que depois terminou por outra causa não ganha o motivo dela.
      this.db.execute<{ origin: string | null; reason: string | null; count: number }>(sql`
          select origin, case when origin = 'CUSTOMER' then reason end as reason,
            count(*)::int as count
          from (
            select (
                select a.origin from ${subscriptionCancellationAudit} a
                where a.subscription_id = s.id and a.withdrawn_at is null and a.superseded_by is null
                order by a.recorded_at desc limit 1
              ) as origin,
              r.reason as reason
            from ${subscriptions} s
            left join ${subscriptionExitReasons} r on r.subscription_id = s.id
            where s.status in ('CANCELED', 'EXPIRED') and s.canceled_at between ${from} and ${to}
              and ${subscriptionIsReal}
          ) as exits
          group by 1, 2`),
      this.db.execute<{ failed: number; expired: number; refunded: number; invalid: boolean }>(sql`
          select
            count(*) filter (where p.status = 'FAILED' and p.created_at between ${from} and ${to})::int as failed,
            count(*) filter (where p.status = 'EXPIRED' and p.created_at between ${from} and ${to})::int as expired,
            count(*) filter (where exists (
              select 1 from jsonb_to_recordset(refunds.events) as event(amount bigint,at timestamptz)
              where event.at between ${from} and ${to}
            ))::int as refunded,
            coalesce(bool_or(not refunds.valid),false) as invalid
          from ${payments} p cross join lateral ${settledRefundsSql(sql.raw('p'))} refunds
          where (p.created_at >= ${from} or p.status = 'REFUNDED' or p.metadata?'partialRefunds') and ${paymentIsReal}`),
      this.db.execute<{ count: number }>(sql`
          select count(*)::int as count
          from ${subscriptionRecoveryCases} rc join ${subscriptions} s on s.id = rc.subscription_id
          where rc.state in ('OPEN', 'PAYMENT_PENDING', 'CANCEL_PENDING', 'MANUAL_REVIEW')
            and ${subscriptionIsReal}`),
      this.db.execute<{
        offerId: string | null
        buyers: number
        subscribed: number
        evidence: unknown
      }>(sql`
          with buyers as (
            select p.metadata->>'offerId' as offer_id, lower(p.customer->>'email') as email,
              min(p.paid_at) as paid_at, array_agg(p.id) as payment_ids, array_agg(distinct p.consumer_id) as consumer_ids
            from ${payments} p
            where p.subscription_id is null and p.status = 'PAID'
              and p.paid_at between ${from} and ${to}
              and p.customer->>'email' is not null and ${paymentIsReal} ${notPrepaid}
            group by 1, 2
          )
          select b.offer_id as "offerId", count(*)::int as buyers,
            count(*) filter (where sub.id is not null)::int as subscribed,
            coalesce(jsonb_agg(jsonb_build_object(
              'subscriptionId', sub.id, 'consumerId', sub.consumer_id,
              'accountId', sub.account, 'orderId', sub.order_id, 'leadId', sub.lead_id,
              'changeId', sub.change_id, 'idempotencyKey', sub.idempotency_key,
              'creditSourceId', sub.credit_source_id,
              'hasFirstChargePricing', sub.first_charge_pricing is not null,
              'walletCredit', exists (
                select 1 from ${creditApplications} ca where ca.consumer_id = sub.consumer_id
                  and ca.account_id::text = sub.account and ca.order_id::text = sub.order_id
                  and ca.state in ('reserved', 'applied', 'reversed')
              ),
              'sources', (select coalesce(jsonb_agg(jsonb_build_object(
                'id', source.id, 'consumerId', source.consumer_id,
                'claim', source.metadata->'planChangeCredit',
                'history', source.metadata->'planChangeCreditHistory'
              )), '[]'::jsonb) from ${payments} source
                where source.id = any(b.payment_ids) and source.id::text = sub.credit_source_id)
            )) filter (where sub.id is not null), '[]'::jsonb) as evidence
          from buyers b
          left join lateral (
            select s.id, s.consumer_id, s.idempotency_key, s.first_charge_pricing,
              s.metadata->>'accountUserId' as account, s.metadata->>'familyOrderId' as order_id,
              s.metadata->>'leadId' as lead_id, s.metadata->>'planChangeId' as change_id,
              s.metadata->>'planChangeCreditSource' as credit_source_id
            from ${subscriptions} s
            where lower(s.customer->>'email') = b.email and s.consumer_id = any(b.consumer_ids)
              and ${subscriptionIsReal}
              and s.created_at between b.paid_at and b.paid_at + interval '180 days'
              and exists (select 1 from ${subscriptionPaidCycles} c where c.subscription_id = s.id)
            order by s.created_at limit 1
          ) sub on true
          group by 1 order by buyers desc limit 100`),
    ])

    const exits = [...exitRows]
    const sumBy = <K extends string>(key: (row: (typeof exits)[number]) => K | null) => {
      const totals = new Map<K | null, number>()
      for (const row of exits) {
        const value = key(row)
        totals.set(value, (totals.get(value) ?? 0) + Number(row.count))
      }
      return [...totals.entries()]
        .map(([value, count]) => ({ value, count }))
        .sort((a, b) => b.count - a.count)
    }
    const byCohort = new Map([...cohortRows].map((row) => [String(row.month), row]))
    const charges = [...chargeRows][0]
    assertRefundProjectionValid(charges?.invalid)
    for (const row of prepaidRows) assertRefundProjectionValid(row.invalid)

    return {
      window: { from: input.from.toISOString(), to: input.to.toISOString() },
      excludedAccounts: Number([...excluded][0]?.count ?? 0),
      activeFamilies: Number([...distinctFamilies][0]?.families ?? 0),
      activeByPlan: [...activeRows].map((row) => ({
        offerId: row.offerId === null ? null : String(row.offerId),
        intervalMonths: Math.max(1, Number(row.intervalMonths)),
        families: Number(row.families),
        monthlyEquivalentCents: Number(row.monthly),
      })),
      prepaid: [...prepaidRows].map((row) => ({
        offerId: String(row.offerId),
        families: Number(row.families),
        monthlyEquivalentCents: Number(row.monthly),
      })),
      cohorts: months.map((month) => {
        const row = byCohort.get(month)
        return {
          month,
          started: Number(row?.started ?? 0),
          active: Number(row?.active ?? 0),
          canceled: Number(row?.canceled ?? 0),
        }
      }),
      exits: {
        total: exits.reduce((sum, row) => sum + Number(row.count), 0),
        byOrigin: sumBy((row) => (row.origin as CancellationOriginKey | null) ?? null).map(
          ({ value, count }) => ({ origin: value, count }),
        ),
        byReason: sumBy((row) => (row.reason as ExitReason | null) ?? null).map(
          ({ value, count }) => ({ reason: value, count }),
        ),
      },
      charges: {
        failed: Number(charges?.failed ?? 0),
        expired: Number(charges?.expired ?? 0),
        refunded: Number(charges?.refunded ?? 0),
        openRecoveryCases: Number([...recoveryRows][0]?.count ?? 0),
      },
      oneTimeToSubscription: [...oneTimeRows].map((row) => ({
        offerId: row.offerId === null ? null : String(row.offerId),
        buyers: Number(row.buyers),
        subscribedWithin180: Number(row.subscribed),
        usedCredit: attributedCourseCreditCount(row.evidence),
      })),
    }
  }
}
