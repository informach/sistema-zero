import { and, asc, eq, gt, inArray, isNotNull, isNull, lt, or, sql } from 'drizzle-orm'
import { PaymentAggregate, type PaymentSnapshot } from '../../../domain/payment/payment.aggregate'
import { providerReviewInstant } from '../../../domain/payment/provider-financial-review'
import { readPurchaseContractReference } from '../../../domain/payment/purchase-contract-reference'
import type {
  ClaimedCharge,
  PaymentProviderRead,
  PaymentRepository,
} from '../../../domain/ports/payment-repository.port'
import {
  readProviderCreation,
  startProviderCreation,
} from '../../../domain/shared/provider-creation'
import { verifiedBillingAudience } from '../../../domain/subscription-recovery/billing-audience'
import type { Currency } from '../../../domain/value-objects/money'
import { PG_CHANNELS } from './channels'
import { ConcurrencyConflictError } from './concurrency.error'
import type { Database } from './db'
import { DrizzleFinancialSourceJournal } from './financial-source-journal'
import {
  outbox,
  paidPeriodRecovery,
  payments,
  subscriptions,
  toDomainPaymentStatus,
} from './schema'

type PaymentRow = typeof payments.$inferSelect

/**
 * Repositório do agregado de pagamento (Drizzle/Postgres).
 *
 * `save` persiste o agregado e grava seus eventos de domínio no outbox na MESMA
 * transação — é o ponto-chave do _transactional outbox_: ou tudo é gravado, ou
 * nada é. O poller publica os eventos depois.
 */
export class DrizzlePaymentRepository implements PaymentRepository {
  private readonly financialSources: DrizzleFinancialSourceJournal
  constructor(private readonly db: Database) {
    this.financialSources = new DrizzleFinancialSourceJournal(db)
  }

  async save(payment: PaymentAggregate, options?: PaymentProviderRead): Promise<void> {
    const readContext =
      options === undefined
        ? null
        : JSON.stringify({
            paymentId: payment.id,
            startedAt: providerReviewInstant(options.providerReadStartedAt),
          })
    const snap = payment.toSnapshot()
    const events = [...payment.events]
    const creditContext =
      options?.creditReversal === undefined
        ? null
        : JSON.stringify({
            sourcePaymentId: snap.id,
            sourcePaymentVersion: snap.version,
            ...options.creditReversal,
          })
    const values = snapshotToRow(snap)

    await this.financialSources.transact(
      snap.subscriptionId
        ? { kind: 'subscription', id: snap.subscriptionId }
        : { kind: 'payment', id: snap.id },
      snap.consumerId,
      async (tx) => {
        if (readContext !== null)
          await tx.execute(
            sql`select set_config('payments.provider_settlement_read', ${readContext}, true)`,
          )
        if (creditContext !== null)
          await tx.execute(
            sql`select set_config('payments.credit_reversal_read', ${creditContext}, true)`,
          )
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
              providerCreation: values.providerCreation,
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

        if (
          snap.status === 'PAID' &&
          snap.subscriptionId &&
          readPurchaseContractReference(snap.metadata) &&
          snap.cycleAccess?.kind !== 'VERIFIED_PERIOD'
        ) {
          await tx.insert(paidPeriodRecovery).values({ paymentId: snap.id }).onConflictDoNothing()
        } else {
          await tx.delete(paidPeriodRecovery).where(eq(paidPeriodRecovery.paymentId, snap.id))
        }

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
      },
      options?.creditReversal
        ? [{ kind: 'subscription', id: options.creditReversal.targetSubscriptionId }]
        : [],
    )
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

  async claimPendingCharges(limit: number): Promise<ClaimedCharge[]> {
    return this.db.transaction(async (tx) => {
      const locked = await tx
        .select()
        .from(payments)
        .where(
          and(
            inArray(payments.method, ['PIX', 'BOLETO']),
            eq(payments.status, 'PENDING'),
            isNull(payments.providerPaymentId),
            eq(payments.chargeAttempts, 0),
            isNull(payments.chargeClaimedAt),
            or(
              isNull(payments.providerCreation),
              sql`${payments.providerCreation}->>'mode' = 'ASYNC' and ${payments.providerCreation}->>'state' = 'PREPARED'`,
            ),
          ),
        )
        .orderBy(asc(payments.createdAt))
        .limit(limit)
        .for('update', { skipLocked: true })

      if (locked.length === 0) return []

      const claimed: ClaimedCharge[] = []
      for (let row of locked) {
        // Only an actually unclaimed legacy queue row can be adopted. Its original hash stays unknown.
        if (!row.providerCreation) {
          const [prepared] = await tx
            .update(payments)
            .set({
              version: row.version + 1,
              providerCreation: {
                version: 1,
                mode: 'ASYNC',
                requestHash: null,
                state: 'PREPARED',
                executionId: null,
                startedAt: null,
              },
            })
            .where(and(eq(payments.id, row.id), eq(payments.version, row.version)))
            .returning()
          if (!prepared) throw new ConcurrencyConflictError(row.id)
          row = prepared
        }
        const creation = readProviderCreation(row.providerCreation)
        if (creation?.mode !== 'ASYNC') throw new Error('Missing asynchronous preparation')
        const now = new Date()
        const [started] = await tx
          .update(payments)
          .set({
            version: row.version + 1,
            providerCreation: startProviderCreation(creation, crypto.randomUUID(), now),
            chargeClaimedAt: now,
            chargeAttempts: row.chargeAttempts + 1,
          })
          .where(and(eq(payments.id, row.id), eq(payments.version, row.version)))
          .returning()
        if (!started) throw new ConcurrencyConflictError(row.id)
        claimed.push({
          payment: PaymentAggregate.restore(rowToSnapshot(started)),
          attempts: started.chargeAttempts,
        })
      }
      return claimed
    })
  }

  async findStalePendingCharges(limit: number, olderThanMs: number): Promise<PaymentAggregate[]> {
    if (
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      !Number.isSafeInteger(olderThanMs) ||
      olderThanMs < 0
    )
      throw new Error('Invalid reconciliation batch or interval')
    return this.db.transaction(async (tx) => {
      const dueAt = sql`greatest(${payments.updatedAt}, coalesce(${payments.reconciliationAttemptedAt}, ${payments.updatedAt}))`
      const selected = await tx
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.status, 'PENDING'),
            // Cartão entra aqui (não em claimPendingCharges): cobrado de forma
            // síncrona, mas um `waiting` (em análise) precisa ser reconciliado.
            inArray(payments.method, ['PIX', 'BOLETO', 'CREDIT_CARD']),
            or(
              isNotNull(payments.providerPaymentId),
              and(
                eq(payments.method, 'PIX'),
                sql`${payments.providerCreation}->>'state' in ('EXECUTING', 'UNKNOWN')`,
              ),
            ),
            sql`${dueAt} < clock_timestamp() - ${olderThanMs} * interval '1 millisecond'`,
          ),
        )
        .orderBy(asc(dueAt), asc(payments.id))
        .limit(limit)
        .for('update', { skipLocked: true })
      if (selected.length === 0) return []
      const rows = await tx
        .update(payments)
        .set({ reconciliationAttemptedAt: sql`clock_timestamp()` })
        .where(
          inArray(
            payments.id,
            selected.map((row) => row.id),
          ),
        )
        .returning()
      return rows.map((row) => PaymentAggregate.restore(rowToSnapshot(row)))
    })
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
    providerCreation: snap.providerCreation ?? null,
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
    providerCreation: row.providerCreation,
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
