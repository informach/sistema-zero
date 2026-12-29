import {
  and,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  isNotNull,
  lte,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import type { BusinessAudienceFilter } from '../../../domain/business-audience'
import { PaymentAggregate } from '../../../domain/payment/payment.aggregate'
import type {
  AdminPaymentListFilters,
  PaymentAdminReadRepository,
  PaymentDailyBucket,
  PaymentDailyRange,
  PaymentDailyStats,
  PaymentMethodBucket,
  PaymentOpsSnapshot,
  PaymentStats,
  PaymentStatsRange,
  PaymentStatusBucket,
} from '../../../domain/ports/payment-admin-read.port'
import { businessAudienceWhere } from './business-audience'
import type { Database } from './db'
import { rowToSnapshot } from './payment.repository'
import { outbox, payments, toDomainPaymentStatus, webhookDeliveries } from './schema'
import { assertRefundProjectionValid, settledRefundsSql } from './settled-refunds.sql'

/** Fuso do RELATÓRIO: os buckets diários usam o dia civil brasileiro (os
 *  timestamptz são UTC no banco — truncar cru deslocaria vendas da noite). */
const REPORT_TZ = 'America/Sao_Paulo'

/**
 * Adapter de LEITURA admin (Drizzle/Postgres). Apenas SELECTs (cross-consumer):
 * listagem filtrada/paginada, agregações de receita e contadores de lag. Não
 * participa do hot-path de escrita (sem outbox/concorrência).
 */
export class DrizzlePaymentAdminReadRepository implements PaymentAdminReadRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string, audience?: BusinessAudienceFilter): Promise<PaymentAggregate | null> {
    const [row] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), businessAudienceWhere(payments.reportingAudience, audience)))
      .limit(1)
    return row ? PaymentAggregate.restore(rowToSnapshot(row)) : null
  }

  async list(
    filters: AdminPaymentListFilters,
  ): Promise<{ items: PaymentAggregate[]; total: number }> {
    const where = this.buildWhere(filters)
    const [rows, [totalRow]] = await Promise.all([
      this.db
        .select()
        .from(payments)
        .where(where)
        .orderBy(desc(payments.createdAt))
        .limit(filters.limit)
        .offset(filters.offset),
      this.db.select({ v: count() }).from(payments).where(where),
    ])
    return {
      items: rows.map((row) => PaymentAggregate.restore(rowToSnapshot(row))),
      total: totalRow?.v ?? 0,
    }
  }

  async stats(range: PaymentStatsRange): Promise<PaymentStats> {
    const conds: SQL[] = []
    const audience = businessAudienceWhere(payments.reportingAudience, range.audience)
    if (audience) conds.push(audience)
    if (range.from) conds.push(gte(payments.createdAt, range.from))
    if (range.to) conds.push(lte(payments.createdAt, range.to))
    const where = conds.length ? and(...conds) : undefined

    const [byStatusRows, byMethodRows, refundRows] = await Promise.all([
      this.db
        .select({
          status: payments.status,
          c: count(),
          sum: sql<string>`coalesce(sum(${payments.amountInCents}), 0)::text`,
        })
        .from(payments)
        .where(where)
        .groupBy(payments.status),
      this.db
        .select({
          method: payments.method,
          c: count(),
          sum: sql<string>`coalesce(sum(${payments.amountInCents}), 0)::text`,
        })
        .from(payments)
        .where(where)
        .groupBy(payments.method),
      // Coorte por created_at; a série diária abaixo mede eventos de caixa na janela.
      this.db.execute<{ total: string; invalid: boolean }>(sql`
        select coalesce(sum(refunds.settled),0)::text as total,
          coalesce(bool_or(not refunds.valid),false) as invalid
        from ${payments} cross join lateral ${settledRefundsSql(sql`${payments}`)} refunds
        where ${where ?? sql`true`}`),
    ])
    assertRefundProjectionValid(refundRows[0]?.invalid)

    const byStatus: PaymentStatusBucket[] = byStatusRows.map((r) => ({
      status: toDomainPaymentStatus(r.status),
      count: r.c,
      amountInCents: r.sum,
    }))
    const byMethod: PaymentMethodBucket[] = byMethodRows.map((r) => ({
      method: r.method,
      count: r.c,
      amountInCents: r.sum,
    }))
    const paid = byStatus.find((b) => b.status === 'PAID')

    return {
      totalCount: byStatus.reduce((acc, b) => acc + b.count, 0),
      paidCount: paid?.count ?? 0,
      paidAmountInCents: paid?.amountInCents ?? '0',
      refundedAmountInCents: refundRows[0]?.total ?? '0',
      byStatus,
      byMethod,
    }
  }

  /**
   * Série diária p/ o painel "Gestão de vendas". Três agregações por dia civil
   * em `REPORT_TZ`: transações (criadas), recebido (confirmados por `paid_at` —
   * inclui linhas hoje REFUNDED, pois o dinheiro ENTROU naquele dia) e estornos
   * por evento liquidado: parcial em completedAt, integral só o restante não devolvido.
   * Integral nativo usa refundOperation.completedAt; legado conserva refundedAt/updatedAt.
   * A janela mede caixa, independente da coorte created_at. Líquido = recebido − devolvido.
   */
  async statsDaily(range: PaymentDailyRange): Promise<PaymentDailyStats> {
    const audience = businessAudienceWhere(payments.reportingAudience, range.audience)
    const offerFilter = range.offerIds?.length
      ? inArray(sql`(${payments.metadata} ->> 'offerId')`, range.offerIds)
      : undefined

    // Fuso INLINE (sql.raw, constante do código): como a expressão aparece no
    // SELECT e no GROUP BY, um bind param geraria placeholders distintos
    // ($1 ≠ $2) e o Postgres rejeitaria o agrupamento (42803).
    const tz = sql.raw(`'${REPORT_TZ}'`)
    const createdDay = sql<string>`((${payments.createdAt} AT TIME ZONE ${tz})::date)::text`
    const paidDay = sql<string>`((${payments.paidAt} AT TIME ZONE ${tz})::date)::text`
    const amountSum = sql<string>`coalesce(sum(${payments.amountInCents}), 0)::text`

    const [createdRows, paidRows, refundedRows] = await Promise.all([
      this.db
        .select({ day: createdDay, c: count() })
        .from(payments)
        .where(
          and(
            gte(payments.createdAt, range.from),
            lte(payments.createdAt, range.to),
            offerFilter,
            audience,
          ),
        )
        .groupBy(createdDay),
      this.db
        .select({ day: paidDay, sum: amountSum })
        .from(payments)
        .where(
          and(
            isNotNull(payments.paidAt),
            gte(payments.paidAt, range.from),
            lte(payments.paidAt, range.to),
            offerFilter,
            audience,
          ),
        )
        .groupBy(paidDay),
      this.db.execute<{ day: string | null; c: number; sum: string; invalid: boolean }>(sql`
        select ((event.at at time zone ${tz})::date)::text as day,
          count(distinct ${payments.id})::int as c,coalesce(sum(event.amount),0)::text as sum,
          coalesce(bool_or(not refunds.valid),false) as invalid
        from ${payments} cross join lateral ${settledRefundsSql(sql`${payments}`)} refunds
        left join lateral jsonb_to_recordset(refunds.events) as event(amount bigint,at timestamptz) on true
        where ${and(offerFilter, audience) ?? sql`true`}
          and (not refunds.valid or event.at between ${range.from.toISOString()}::timestamptz and ${range.to.toISOString()}::timestamptz)
        group by day`),
    ])

    for (const row of refundedRows) assertRefundProjectionValid(row.invalid)
    const buckets = new Map<string, PaymentDailyBucket>()
    const bucket = (day: string): PaymentDailyBucket => {
      let b = buckets.get(day)
      if (!b) {
        b = {
          day,
          grossAmountInCents: '0',
          refundedAmountInCents: '0',
          netAmountInCents: '0',
          transactions: 0,
          cancellations: 0,
        }
        buckets.set(day, b)
      }
      return b
    }
    for (const r of createdRows) bucket(r.day).transactions = r.c
    for (const r of paidRows) bucket(r.day).grossAmountInCents = r.sum
    for (const r of refundedRows) {
      if (r.day === null) throw new Error('Data da devolução indisponível.')
      const b = bucket(r.day)
      b.cancellations = r.c
      b.refundedAmountInCents = r.sum
    }
    for (const b of buckets.values()) {
      b.netAmountInCents = (
        BigInt(b.grossAmountInCents) - BigInt(b.refundedAmountInCents)
      ).toString()
    }

    return {
      from: range.from.toISOString(),
      to: range.to.toISOString(),
      days: [...buckets.values()].sort((a, b) => a.day.localeCompare(b.day)),
    }
  }

  async ops(): Promise<PaymentOpsSnapshot> {
    // 1 query por tabela com `count(*) FILTER` (era 6 counts paralelos = 6
    // conexões do pool por chamada — o painel polling esse endpoint disputava o
    // pool com o hot path). Os WHERE preservam o uso dos índices por status.
    const [[outboxRow], [paymentsRow], [deliveriesRow]] = await Promise.all([
      this.db
        .select({
          pending: sql<number>`(count(*) filter (where ${outbox.status} = 'PENDING'))::int`,
          dead: sql<number>`(count(*) filter (where ${outbox.status} = 'DEAD'))::int`,
          oldestPendingAgeSeconds: sql<
            number | null
          >`floor(extract(epoch from (now() - min(${outbox.createdAt}) filter (where ${outbox.status} = 'PENDING'))))::int`,
        })
        .from(outbox)
        .where(inArray(outbox.status, ['PENDING', 'DEAD'])),
      this.db
        .select({
          awaitingCharge: sql<number>`(count(*) filter (where ${payments.providerPaymentId} is null))::int`,
          reconcilePending: sql<number>`(count(*) filter (where ${payments.providerPaymentId} is not null))::int`,
          amountMismatch: sql<number>`(count(*) filter (where ${payments.metadata} ? 'amountMismatch'))::int`,
        })
        .from(payments)
        .where(eq(payments.status, 'PENDING')),
      this.db
        .select({
          pending: sql<number>`(count(*) filter (where ${webhookDeliveries.status} = 'PENDING'))::int`,
          dead: sql<number>`(count(*) filter (where ${webhookDeliveries.status} = 'DEAD'))::int`,
          oldestPendingAgeSeconds: sql<
            number | null
          >`floor(extract(epoch from (now() - min(${webhookDeliveries.createdAt}) filter (where ${webhookDeliveries.status} = 'PENDING'))))::int`,
        })
        .from(webhookDeliveries)
        .where(inArray(webhookDeliveries.status, ['PENDING', 'DEAD'])),
    ])

    return {
      outboxPending: outboxRow?.pending ?? 0,
      outboxDead: outboxRow?.dead ?? 0,
      paymentsAwaitingCharge: paymentsRow?.awaitingCharge ?? 0,
      webhookDeliveriesPending: deliveriesRow?.pending ?? 0,
      webhookDeliveriesDead: deliveriesRow?.dead ?? 0,
      reconcilePending: paymentsRow?.reconcilePending ?? 0,
      outboxOldestPendingAgeSeconds: outboxRow?.oldestPendingAgeSeconds ?? null,
      webhookDeliveriesOldestPendingAgeSeconds: deliveriesRow?.oldestPendingAgeSeconds ?? null,
      amountMismatchPending: paymentsRow?.amountMismatch ?? 0,
    }
  }

  private buildWhere(filters: AdminPaymentListFilters): SQL | undefined {
    const conds: SQL[] = []
    const audience = businessAudienceWhere(payments.reportingAudience, filters.audience)
    if (audience) conds.push(audience)
    if (filters.status) conds.push(eq(payments.status, filters.status))
    if (filters.method) conds.push(eq(payments.method, filters.method))
    if (filters.consumerId) conds.push(eq(payments.consumerId, filters.consumerId))
    if (filters.customerEmail !== undefined)
      conds.push(
        sql`lower(trim(${payments.customer} ->> 'email')) = ${filters.customerEmail.trim().toLowerCase()}`,
      )
    if (filters.from) conds.push(gte(payments.createdAt, filters.from))
    if (filters.to) conds.push(lte(payments.createdAt, filters.to))
    if (filters.q) {
      const pattern = `%${filters.q}%`
      const search = or(
        ilike(payments.txid, pattern),
        ilike(payments.providerPaymentId, pattern),
        sql`${payments.id}::text ILIKE ${pattern}`,
        sql`(${payments.customer} ->> 'email') ILIKE ${pattern}`,
      )
      if (search) conds.push(search)
    }
    return conds.length ? and(...conds) : undefined
  }
}
