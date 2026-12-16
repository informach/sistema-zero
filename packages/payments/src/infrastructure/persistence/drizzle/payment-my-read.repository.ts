import { FAMILY_ORDER_BILLING_SOURCE } from '@sistemazero/core/commerce/family-order'
import { FAMILY_BONUS_BASIS_KEYS, readFamilyBonusBasis } from '@sistemazero/core/referrals'
import { and, count, desc, eq, inArray, lt, ne, or, type SQL, sql } from 'drizzle-orm'
import { PaymentAggregate } from '../../../domain/payment/payment.aggregate'
import { PAYMENT_KIND_SQL_KEYS, type PaymentKind } from '../../../domain/payment/payment-kind'
import {
  PAID_OFFERS_LIMIT,
  type PaidOffersQuery,
  type PaidOffersReader,
} from '../../../domain/ports/paid-offers-read.port'
import type {
  FamilyPaymentsFilter,
  MyPaymentsFilter,
  PaymentMyReadRepository,
} from '../../../domain/ports/payment-my-read.port'
import type { Database } from './db'
import { rowToSnapshot } from './payment.repository'
import { payments, subscriptions } from './schema'

/**
 * Adapter de LEITURA self-service do comprador (Drizzle/Postgres). Apenas
 * SELECTs escopados por `lower(customer->>'email')` — casa o índice de expressão
 * `payments_customer_email_idx`. Fora do hot-path de escrita.
 */
export class DrizzlePaymentMyReadRepository implements PaymentMyReadRepository, PaidOffersReader {
  constructor(private readonly db: Database) {}

  /** Ofertas já pagas pelo e-mail antes da data (o histórico da primeira assinatura). */
  async listPaidOfferIds(query: PaidOffersQuery): Promise<string[]> {
    const offerId = sql<string>`${payments.metadata} ->> 'offerId'`
    const rows = await this.db
      .selectDistinct({ offerId })
      .from(payments)
      .where(
        and(
          emailMatches(query.email),
          eq(payments.status, 'PAID'),
          lt(payments.paidAt, query.before),
          sql`${payments.metadata} ? 'offerId'`,
          query.excludePaymentId ? ne(payments.id, query.excludePaymentId) : undefined,
        ),
      )
      .limit(PAID_OFFERS_LIMIT + 1)
    if (rows.length > PAID_OFFERS_LIMIT) throw new Error('Paid offer history exceeds read budget')
    return rows.flatMap((row) => (row.offerId ? [row.offerId] : []))
  }

  async hasPaidFamilyBase(query: PaidOffersQuery): Promise<boolean> {
    const rows = await this.db
      .select({ metadata: payments.metadata })
      .from(payments)
      .where(
        and(
          emailMatches(query.email),
          eq(payments.status, 'PAID'),
          lt(payments.paidAt, query.before),
          sql`${payments.metadata} ? ${FAMILY_BONUS_BASIS_KEYS.offerId}`,
          query.excludePaymentId ? ne(payments.id, query.excludePaymentId) : undefined,
        ),
      )
      .limit(1)
    const row = rows[0]
    if (!row) return false
    // Uma origem familiar malformada não prova que nunca houve base: a entrega deve voltar.
    if (!readFamilyBonusBasis(row.metadata ?? {})) throw new Error('Invalid family payment history')
    return true
  }

  async listByEmail(
    filter: MyPaymentsFilter,
  ): Promise<{ items: PaymentAggregate[]; total: number }> {
    return this.page(and(emailMatches(filter.email), kindMatches(filter.kind)), filter)
  }

  /**
   * Histórico da família (Mesa da família, lote 6): as compras de quem vê, todas; as dos outros
   * adultos atuais só quando são DESTA família: `metadata.familyId`, ou a assinatura do pacote da
   * família (pela própria assinatura do ciclo ou pelo `familyOrderId` do pedido). Cada e-mail
   * casa o índice `(lower(customer->>'email'), created_at)`; a assinatura, o parcial da família.
   */
  async listForFamily(
    filter: FamilyPaymentsFilter,
  ): Promise<{ items: PaymentAggregate[]; total: number }> {
    const own = filter.ownEmail.trim().toLowerCase()
    const others = [...new Set(filter.otherEmails.map((email) => email.trim().toLowerCase()))]
      .filter(Boolean)
      .filter((email) => email !== own)
    const familyId = filter.familyId.toLowerCase()
    if (!own && others.length === 0) return { items: [], total: 0 }
    const email = sql`lower((${payments.customer} ->> 'email'))`
    const ofFamily = sql`(
      lower(${payments.metadata} ->> 'familyId') = ${familyId}
      or exists (
        select 1 from ${subscriptions} s
        where (s.metadata ->> 'billingAudienceSource') = ${FAMILY_ORDER_BILLING_SOURCE}
          and (s.metadata ->> 'familyId') = ${familyId}
          and (
            s.id = ${payments.subscriptionId}
            or (
              jsonb_typeof(${payments.metadata} -> 'familyOrderId') = 'string'
              and (s.metadata ->> 'familyOrderId') = (${payments.metadata} ->> 'familyOrderId')
            )
          )
      )
    )`
    const mine = own ? sql`${email} = ${own}` : undefined
    const theirs = others.length ? and(inArray(email, others), ofFamily) : undefined
    return this.page(and(or(mine, theirs), kindMatches(filter.kind)), filter)
  }

  private async page(
    where: SQL | undefined,
    filter: { limit: number; offset: number },
  ): Promise<{ items: PaymentAggregate[]; total: number }> {
    const [rows, [totalRow]] = await Promise.all([
      this.db
        .select()
        .from(payments)
        .where(where)
        .orderBy(desc(payments.createdAt), desc(payments.id))
        .limit(filter.limit)
        .offset(filter.offset),
      this.db.select({ v: count() }).from(payments).where(where),
    ])
    return {
      items: rows.map((row) => PaymentAggregate.restore(rowToSnapshot(row))),
      total: totalRow?.v ?? 0,
    }
  }

  async findByEmailAndId(email: string, id: string): Promise<PaymentAggregate | null> {
    // O e-mail entra no WHERE (não só o id): id de outro comprador → null (anti-IDOR).
    const [row] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.id, id), emailMatches(email)))
      .limit(1)
    return row ? PaymentAggregate.restore(rowToSnapshot(row)) : null
  }
}

/**
 * O MESMO `paymentKindOf` (`domain/payment/payment-kind.ts`), em SQL e na mesma ordem. Mudou lá,
 * mude aqui: `tests/db/family-billing.test.ts` confere os dois na mesma tabela de casos.
 */
export function paymentKindSql(): SQL {
  const k = PAYMENT_KIND_SQL_KEYS
  const m = payments.metadata
  return sql`case
    when ${payments.subscriptionId} is not null then 'subscription'
    when jsonb_typeof(${m} -> ${k.allocation}::text) = 'string' then
      case
        when strpos(${m} ->> ${k.allocation}::text, ${k.baseRole}::text) > 0 then 'subscription'
        when strpos(${m} ->> ${k.allocation}::text, ${k.otherRole}::text) > 0 then 'library'
        else 'subscription'
      end
    when jsonb_typeof(${m} -> 'familyOrderId') = 'string' then
      case when jsonb_typeof(${m} -> ${k.familyBase}::text) = 'string' then 'subscription' else 'one_time' end
    when jsonb_typeof(${m} -> 'offerId') = 'string' and ${m} ->> 'offerId' <> '' then 'course'
    else 'one_time'
  end`
}

function kindMatches(kind: PaymentKind | undefined): SQL | undefined {
  return kind ? sql`(${paymentKindSql()}) = ${kind}` : undefined
}

function emailMatches(email: string) {
  return sql`lower((${payments.customer} ->> 'email')) = lower(${email})`
}
