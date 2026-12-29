import { readBillingPeriod } from '@sistemazero/core/billing'
import { and, asc, eq, gt, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm'
import { PaymentAggregate, type PaymentSnapshot } from '../../../domain/payment/payment.aggregate'
import type {
  ClaimedCharge,
  PaymentRepository,
} from '../../../domain/ports/payment-repository.port'
import { conflictsWithVerifiedCycle } from '../../../domain/subscription/billing-origin'
import { verifiedBillingAudience } from '../../../domain/subscription-recovery/billing-audience'
import type { Currency } from '../../../domain/value-objects/money'
import { PG_CHANNELS } from './channels'
import { ConcurrencyConflictError } from './concurrency.error'
import { projectCourseCreditKeys } from './course-credit-keys'
import type { Database } from './db'
import { outbox, payments, subscriptions, toDomainPaymentStatus } from './schema'

type PaymentRow = typeof payments.$inferSelect

/**
 * Repositório do agregado de pagamento (Drizzle/Postgres).
 *
 * `save` persiste o agregado e grava seus eventos de domínio no outbox na MESMA
 * transação — é o ponto-chave do _transactional outbox_: ou tudo é gravado, ou
 * nada é. O poller publica os eventos depois.
 */
export class DrizzlePaymentRepository implements PaymentRepository {
  constructor(private readonly db: Database) {}

  async listVerifiedCycles(subscriptionId: string, consumerId: string) {
    const rows = await this.db
      .select({
        chargeId: payments.providerPaymentId,
        access: payments.cycleAccess,
      })
      .from(payments)
      .where(
        and(
          eq(payments.subscriptionId, subscriptionId),
          eq(payments.consumerId, consumerId),
          eq(payments.provider, 'EFI'),
          eq(payments.method, 'CREDIT_CARD'),
          eq(payments.status, 'PAID'),
          sql`${payments.cycleAccess}->>'kind' = 'VERIFIED_PERIOD'`,
        ),
      )
    return rows.map((row) => {
      if (!row.chargeId || row.access?.kind !== 'VERIFIED_PERIOD')
        throw new Error('Ciclo sem identidade ou período confirmado')
      return { chargeId: row.chargeId, period: readBillingPeriod(row.access.period) }
    })
  }

  async save(payment: PaymentAggregate): Promise<void> {
    const snap = payment.toSnapshot()
    const events = [...payment.events]
    const values = snapshotToRow(snap)

    await this.db.transaction(async (tx) => {
      // Two distinct charge IDs can race for the same month. Serialize grants on
      // the subscription and recheck after the lock, before publishing either event.
      if (
        snap.subscriptionId &&
        snap.provider === 'EFI' &&
        snap.cycleAccess?.kind === 'VERIFIED_PERIOD' &&
        events.some(
          (e) =>
            e.eventName === 'payment.paid' ||
            e.eventName === 'payment.subscription_period_confirmed',
        )
      ) {
        const [monthly] = await tx
          .select({ id: subscriptions.id })
          .from(subscriptions)
          .where(
            and(eq(subscriptions.id, snap.subscriptionId), eq(subscriptions.intervalMonths, 1)),
          )
          .for('update')
        if (monthly) {
          const cycles = await new DrizzlePaymentRepository(tx).listVerifiedCycles(
            snap.subscriptionId,
            snap.consumerId,
          )
          if (conflictsWithVerifiedCycle(cycles, snap.providerPaymentId, snap.cycleAccess.period))
            throw new Error('Período ocupado durante a confirmação. Reconsultar assinatura.')
        }
      }
      if (payment.isNew) {
        // Renovações de assinaturas históricas herdam a classificação já conferida.
        // É só uma projeção de relatórios: não escreve metadata nem autoriza cobrança/acesso.
        if (snap.subscriptionId) {
          const [parent] = await tx
            .select({ audience: subscriptions.reportingAudience })
            .from(subscriptions)
            .where(
              and(
                eq(subscriptions.id, snap.subscriptionId),
                eq(subscriptions.consumerId, snap.consumerId),
              ),
            )
            .limit(1)
          if (parent?.audience) {
            values.reportingAudience =
              values.reportingAudience && values.reportingAudience !== parent.audience
                ? null
                : parent.audience
          }
        }
        // Primeiro INSERT (version 0). A unique (consumer_id, idempotency_key)
        // protege contra duplicação por mesma chave.
        await tx.insert(payments).values(values)
      } else {
        // UPDATE com controle de concorrência otimista: só grava se a versão
        // não mudou desde a leitura → evita lost-update e eventos duplicados de
        // dois writers (ex.: reconciliação vs webhook) sobre o mesmo pagamento.
        const updated = await tx
          .update(payments)
          .set({
            version: snap.version + 1,
            status: values.status,
            amountInCents: values.amountInCents,
            providerPaymentId: values.providerPaymentId,
            txid: values.txid,
            card: values.card,
            pixQrCode: values.pixQrCode,
            boleto: values.boleto,
            boletoRequest: values.boletoRequest,
            customer: values.customer,
            description: values.description,
            metadata: values.metadata,
            failureReason: values.failureReason,
            cycleAccess: values.cycleAccess,
            periodConfirmation: values.periodConfirmation,
            priorFailureReason: values.priorFailureReason,
            priorFailedAt: values.priorFailedAt,
            updatedAt: values.updatedAt,
            paidAt: values.paidAt,
            expiresAt: values.expiresAt,
          })
          .where(and(eq(payments.id, snap.id), eq(payments.version, snap.version)))
          .returning({ id: payments.id })

        if (updated.length === 0) throw new ConcurrencyConflictError(snap.id)
      }

      await projectCourseCreditKeys(tx, snap)
      if (events.length > 0) {
        await tx.insert(outbox).values(
          events.map((event) => ({
            aggregateId: event.aggregateId,
            eventName: event.eventName,
            payload: event.toPayload(),
          })),
        )
        // NOTIFY transacional: só é entregue se a transação commitar (eventos já
        // visíveis). Acorda o OutboxPoller na hora; o poll é a rede de segurança.
        await tx.execute(sql`select pg_notify(${PG_CHANNELS.outbox}, '')`)
      }
    })
    payment.pullEvents()
  }

  async findById(id: string): Promise<PaymentAggregate | null> {
    const [row] = await this.db.select().from(payments).where(eq(payments.id, id)).limit(1)
    return row ? PaymentAggregate.restore(rowToSnapshot(row)) : null
  }

  async findPendingRefundIds(
    limit: number,
    olderThanMs: number,
    afterId?: string,
  ): Promise<string[]> {
    const rows = await this.db
      .select({ id: payments.id })
      .from(payments)
      .where(
        and(
          eq(payments.status, 'PAID'),
          sql`${payments.metadata}->'refundOperation'->>'state' in ('EXECUTING', 'UNKNOWN', 'PENDING')`,
          lt(payments.updatedAt, new Date(Date.now() - olderThanMs)),
          afterId ? gt(payments.id, afterId) : undefined,
        ),
      )
      .orderBy(asc(payments.id))
      .limit(limit)
    return rows.map((row) => row.id)
  }

  async findByIdempotencyKey(
    consumerId: string,
    idempotencyKey: string,
  ): Promise<PaymentAggregate | null> {
    const [row] = await this.db
      .select()
      .from(payments)
      .where(and(eq(payments.consumerId, consumerId), eq(payments.idempotencyKey, idempotencyKey)))
      .limit(1)
    return row ? PaymentAggregate.restore(rowToSnapshot(row)) : null
  }

  async findByTxid(txid: string): Promise<PaymentAggregate | null> {
    const [row] = await this.db.select().from(payments).where(eq(payments.txid, txid)).limit(1)
    return row ? PaymentAggregate.restore(rowToSnapshot(row)) : null
  }

  async findByProviderPaymentId(
    provider: string,
    providerPaymentId: string,
  ): Promise<PaymentAggregate | null> {
    const [row] = await this.db
      .select()
      .from(payments)
      .where(
        and(eq(payments.provider, provider), eq(payments.providerPaymentId, providerPaymentId)),
      )
      .limit(1)
    return row ? PaymentAggregate.restore(rowToSnapshot(row)) : null
  }

  async claimPendingCharges(limit: number, staleAfterMs: number): Promise<ClaimedCharge[]> {
    const staleThreshold = new Date(Date.now() - staleAfterMs)

    return this.db.transaction(async (tx) => {
      const locked = await tx
        .select({ id: payments.id })
        .from(payments)
        .where(
          and(
            inArray(payments.method, ['PIX', 'BOLETO']),
            eq(payments.status, 'PENDING'),
            isNull(payments.providerPaymentId),
            or(isNull(payments.chargeClaimedAt), lt(payments.chargeClaimedAt, staleThreshold)),
          ),
        )
        .orderBy(asc(payments.createdAt))
        .limit(limit)
        .for('update', { skipLocked: true })

      if (locked.length === 0) return []

      const ids = locked.map((r) => r.id)
      // UPDATE ... RETURNING devolve as linhas pós-incremento na MESMA round-trip
      // — sem SELECT extra dentro da transação com lock (janela menor sob burst).
      const rows = await tx
        .update(payments)
        .set({ chargeClaimedAt: new Date(), chargeAttempts: sql`${payments.chargeAttempts} + 1` })
        .where(inArray(payments.id, ids))
        .returning()
      return rows.map((row) => ({
        payment: PaymentAggregate.restore(rowToSnapshot(row)),
        attempts: row.chargeAttempts,
      }))
    })
  }

  async findStalePendingCharges(limit: number, olderThanMs: number): Promise<PaymentAggregate[]> {
    const threshold = new Date(Date.now() - olderThanMs)
    const rows = await this.db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.status, 'PENDING'),
          // Cartão entra aqui (não em claimPendingCharges): cobrado de forma
          // síncrona, mas um `waiting` (em análise) precisa ser reconciliado.
          inArray(payments.method, ['PIX', 'BOLETO', 'CREDIT_CARD']),
          isNotNull(payments.providerPaymentId),
          lt(payments.updatedAt, threshold),
        ),
      )
      .orderBy(asc(payments.updatedAt))
      .limit(limit)
    return rows.map((row) => PaymentAggregate.restore(rowToSnapshot(row)))
  }
}

export function snapshotToRow(snap: PaymentSnapshot): typeof payments.$inferInsert {
  return {
    id: snap.id,
    version: snap.version,
    consumerId: snap.consumerId,
    status: snap.status,
    method: snap.methodType,
    amountInCents: snap.amountInCents,
    currency: snap.currency,
    provider: snap.provider,
    providerPaymentId: snap.providerPaymentId,
    txid: snap.txid,
    idempotencyKey: snap.idempotencyKey,
    // NUNCA persiste o `token` (payment_token da Efí): é single-use, já foi
    // consumido na cobrança e nada o lê de volta — guardá-lo só ampliaria o
    // raio de um vazamento de banco. Persistimos apenas brand/last4/parcelas.
    card: snap.card
      ? { brand: snap.card.brand, last4: snap.card.last4, installments: snap.card.installments }
      : snap.card,
    pixQrCode: snap.pixQrCode,
    boleto: snap.boleto,
    boletoRequest: snap.boletoRequest,
    customer: snap.customer,
    description: snap.description,
    metadata: snap.metadata,
    reportingAudience: verifiedBillingAudience(snap.metadata),
    failureReason: snap.failureReason,
    cycleAccess: snap.cycleAccess,
    periodConfirmation: snap.periodConfirmation,
    priorFailureReason: snap.priorFailureReason,
    priorFailedAt: snap.priorFailedAt,
    subscriptionId: snap.subscriptionId,
    createdAt: snap.createdAt,
    updatedAt: snap.updatedAt,
    paidAt: snap.paidAt,
    expiresAt: snap.expiresAt,
  }
}

export function rowToSnapshot(row: PaymentRow): PaymentSnapshot {
  return {
    id: row.id,
    version: row.version,
    consumerId: row.consumerId,
    amountInCents: row.amountInCents,
    currency: row.currency as Currency,
    methodType: row.method,
    card: row.card ?? null,
    status: toDomainPaymentStatus(row.status),
    provider: row.provider,
    idempotencyKey: row.idempotencyKey,
    providerPaymentId: row.providerPaymentId,
    txid: row.txid,
    pixQrCode: row.pixQrCode ?? null,
    boleto: row.boleto ?? null,
    boletoRequest: row.boletoRequest ?? null,
    customer: row.customer ?? null,
    description: row.description,
    metadata: row.metadata,
    failureReason: row.failureReason,
    cycleAccess: row.cycleAccess,
    periodConfirmation: row.periodConfirmation,
    priorFailureReason: row.priorFailureReason,
    priorFailedAt: row.priorFailedAt,
    subscriptionId: row.subscriptionId ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    paidAt: row.paidAt,
    expiresAt: row.expiresAt,
  }
}
