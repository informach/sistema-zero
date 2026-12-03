import { readSubscriptionCycleAccess } from '@sistemazero/core/billing'
import {
  captureFinancialSourceSnapshot,
  FINANCIAL_SOURCE_CAPTURE_LIMIT,
  FINANCIAL_SOURCE_CHANGED_EVENT,
  FINANCIAL_SOURCE_UNAVAILABLE_REASONS,
  type FinancialSourceFacts,
  FinancialSourceObservationSchema,
  type FinancialSourceReference,
  FinancialSourceReferenceSchema,
  type FinancialSourceSnapshot,
  FinancialSourceSnapshotSchema,
  type FinancialSourceUnavailableReason,
} from '@sistemazero/core/commerce'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { FinancialSourceNotFoundError } from '../../../domain/payment/financial-source.errors'
import { readPaymentProviderFinancialReview } from '../../../domain/payment/provider-financial-review'
import { readPaymentFullRefundEvidence } from '../../../domain/payment/provider-full-refund-evidence'
import { readPurchaseContractReference } from '../../../domain/payment/purchase-contract-reference'
import { readRefundOperation } from '../../../domain/payment/refund-operation'
import type { FinancialSourceReader } from '../../../domain/ports/financial-source-reader.port'
import { ValidationError } from '../../../domain/shared/errors'
import { cancellationRecordFromWire } from './cancellation-record.mapper'
import { PG_CHANNELS } from './channels'
import type { Database } from './db'
import { readInitialCreditFinancing } from './financial-credit-financing'
import {
  entitlementSourceHeads as heads,
  outbox,
  payments,
  entitlementSourceSnapshots as snapshots,
  subscriptionPaidCycles,
  subscriptions,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Source = FinancialSourceReference['source']
type PaymentRow = typeof payments.$inferSelect
// Never materialize customer/contact/card/provider-response bodies for a financial projection.
const financialPaymentSelection = {
  id: payments.id,
  version: payments.version,
  consumerId: payments.consumerId,
  subscriptionId: payments.subscriptionId,
  status: payments.status,
  provider: payments.provider,
  method: payments.method,
  providerPaymentId: payments.providerPaymentId,
  txid: payments.txid,
  amountInCents: payments.amountInCents,
  currency: payments.currency,
  paidAt: payments.paidAt,
  cycleAccess: payments.cycleAccess,
  metadata: sql<
    Record<string, unknown>
  >`payments.financial_projection_metadata(${payments.metadata})`,
}
type FinancialPaymentRow = Pick<PaymentRow, keyof typeof financialPaymentSelection>

/** Financial evidence only. This journal never resolves accounts or grants access. */
export class DrizzleFinancialSourceJournal implements FinancialSourceReader {
  constructor(private readonly db: Database) {}

  /**
   * The source lock MUST precede every aggregate row lock. All business writes for
   * one source, including its child payments and paid-cycle ledger, belong here.
   * Claims and advisory billing calendars are deliberately outside this protocol.
   * The callback performs local SQL only; no provider or identity RPC under locks.
   */
  async transact<T>(
    source: Source,
    consumerId: string,
    write: (tx: Transaction) => Promise<T>,
    dependencies: Source[] = [],
  ) {
    const identity = FinancialSourceReferenceSchema.pick({ source: true, consumerId: true }).parse({
      source,
      consumerId,
    })
    if (dependencies.length > 1) throw new ValidationError('Dependência financeira excede o limite')
    const keys = [
      ...new Set(
        [
          identity.source,
          ...dependencies.map(
            (dependency) =>
              FinancialSourceReferenceSchema.pick({ source: true }).parse({ source: dependency })
                .source,
          ),
        ].map((item) => `payments:entitlement-source:${item.kind}:${item.id}`),
      ),
    ].sort()
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout = '1500ms'`)
      await tx.execute(sql`set local statement_timeout = '5000ms'`)
      // Order the actual lock identities, including aliases caused by a hash collision.
      const locks = await tx.execute<{ key: string }>(sql`
        select lock_key::text as key from (
          select distinct hashtextextended(value,0) as lock_key
          from unnest(array[${sql.join(
            keys.map((key) => sql`${key}`),
            sql`, `,
          )}]::text[]) as item(value)
        ) ordered order by lock_key`)
      for (const lock of locks)
        await tx.execute(sql`select pg_advisory_xact_lock(${lock.key}::bigint)`)
      const value = await write(tx)
      const evidence = await this.capture(tx, identity.source, identity.consumerId)
      return { value, ...evidence }
    })
  }

  /** Re-observes the full current source, never an old paid pointer supplied by a caller. */
  async observe(source: Source, consumerId: string) {
    const result = await this.transact(source, consumerId, async () => undefined)
    return { reference: result.reference, snapshot: result.snapshot, observedAt: result.observedAt }
  }

  async resolveCurrent(input: FinancialSourceReference, consumerId: string) {
    const requested = FinancialSourceReferenceSchema.parse(input)
    if (requested.consumerId !== consumerId) throw new FinancialSourceNotFoundError()
    const current = await this.transact(requested.source, consumerId, async (tx) => {
      const [original] = await tx
        .select({
          eventId: snapshots.eventId,
          hash: snapshots.snapshotHash,
          consumerId: snapshots.consumerId,
        })
        .from(snapshots)
        .where(
          and(
            eq(snapshots.sourceKind, requested.source.kind),
            eq(snapshots.sourceId, requested.source.id),
            eq(snapshots.sourceVersion, requested.sourceVersion),
          ),
        )
      if (
        !original ||
        original.eventId !== requested.eventId ||
        original.hash !== requested.snapshotHash ||
        original.consumerId !== consumerId
      )
        throw new FinancialSourceNotFoundError()
    })
    return FinancialSourceObservationSchema.parse({
      version: 1,
      reference: current.reference,
      snapshot: current.snapshot,
      observedAt: current.observedAt,
    })
  }

  private async capture(tx: Transaction, source: Source, consumerId: string) {
    const facts = await collectFacts(tx, source, consumerId)
    const [head] = await tx
      .select()
      .from(heads)
      .where(and(eq(heads.sourceKind, source.kind), eq(heads.sourceId, source.id)))
    if (head && head.consumerId !== consumerId)
      throw new ValidationError('Proprietário da fonte financeira divergente')
    const [clock] = await tx.execute<{ now: string }>(sql`select clock_timestamp()::text as now`)
    if (!clock) throw new Error('Relógio financeiro indisponível')
    const now = new Date(clock.now)
    let candidate = await captureFinancialSourceSnapshot(facts, {
      sourceVersion: head?.sourceVersion ?? 1,
      capturedAt: now.toISOString(),
    })
    let stored: typeof snapshots.$inferSelect | undefined
    let snapshot: FinancialSourceSnapshot | undefined
    let changed = head?.contentHash !== candidate.contentHash
    if (head && !changed) {
      const [previous] = await tx
        .select()
        .from(snapshots)
        .where(
          and(
            eq(snapshots.sourceKind, source.kind),
            eq(snapshots.sourceId, source.id),
            eq(snapshots.sourceVersion, head.sourceVersion),
          ),
        )
      if (
        !previous ||
        previous.consumerId !== consumerId ||
        previous.contentHash !== head.contentHash ||
        previous.snapshotHash !== head.snapshotHash
      )
        throw new ValidationError('Cabeça financeira sem snapshot correspondente')
      const previousSnapshot = await verifyStoredSnapshot(previous)
      // An immutable snapshot captured before a recorded payment/refund instant cannot
      // prove that instant, even after a fresh observation. Once the authority clock
      // actually reaches every recorded instant, publish a new immutable proof under
      // the same source fence. Normal observations of already verifiable facts remain stable.
      const latestInstant = latestCaptureInstant(candidate.snapshot.facts)
      changed =
        latestInstant > Date.parse(previousSnapshot.capturedAt) && latestInstant <= now.getTime()
      if (!changed) {
        stored = previous
        snapshot = previousSnapshot
      }
    }
    if (!stored) {
      if (head)
        candidate = await captureFinancialSourceSnapshot(facts, {
          sourceVersion: head.sourceVersion + 1,
          capturedAt: now.toISOString(),
        })
      const eventId = crypto.randomUUID()
      const [inserted] = await tx
        .insert(snapshots)
        .values({
          sourceKind: source.kind,
          sourceId: source.id,
          sourceVersion: candidate.snapshot.sourceVersion,
          consumerId,
          eventId,
          contentHash: candidate.contentHash,
          snapshotHash: candidate.snapshotHash,
          body: candidate.snapshot,
          capturedAt: now,
        })
        .returning()
      if (!inserted) throw new Error('Snapshot financeiro não persistido')
      stored = inserted
      const nextHead = {
        sourceKind: source.kind,
        sourceId: source.id,
        sourceVersion: stored.sourceVersion,
        consumerId,
        contentHash: stored.contentHash,
        snapshotHash: stored.snapshotHash,
        updatedAt: stored.capturedAt,
      }
      if (head) {
        const updated = await tx
          .update(heads)
          .set(nextHead)
          .where(
            and(
              eq(heads.sourceKind, source.kind),
              eq(heads.sourceId, source.id),
              eq(heads.sourceVersion, head.sourceVersion),
            ),
          )
          .returning({ version: heads.sourceVersion })
        if (updated.length !== 1)
          throw new ValidationError('Cabeça financeira alterada por outro writer')
      } else await tx.insert(heads).values(nextHead)
      await tx.insert(outbox).values({
        id: eventId,
        aggregateId: source.id,
        eventName: FINANCIAL_SOURCE_CHANGED_EVENT,
        payload: referenceOf(stored),
      })
      await tx.execute(sql`select pg_notify(${PG_CHANNELS.outbox}, '')`)
    }
    snapshot ??= await verifyStoredSnapshot(stored)
    return { changed, reference: referenceOf(stored), snapshot, observedAt: now.toISOString() }
  }
}

async function verifyStoredSnapshot(stored: typeof snapshots.$inferSelect) {
  const snapshot = FinancialSourceSnapshotSchema.parse(stored.body)
  if (
    (await sha256Hex(canonicalJson(snapshot))) !== stored.snapshotHash ||
    (await sha256Hex(canonicalJson(snapshot.facts))) !== stored.contentHash
  )
    throw new ValidationError('Integridade do snapshot financeiro divergente')
  return snapshot
}

function latestCaptureInstant(facts: FinancialSourceFacts): number {
  let latest = -Infinity
  for (const capture of facts.captures) {
    if (capture.paidAt !== null) latest = Math.max(latest, Date.parse(capture.paidAt))
    if (capture.refundedAt !== null) latest = Math.max(latest, Date.parse(capture.refundedAt))
    for (const occurrence of capture.providerReview?.occurrences ?? []) {
      latest = Math.max(latest, Date.parse(occurrence.observedAt))
      if (occurrence.resolution)
        latest = Math.max(latest, Date.parse(occurrence.resolution.observedAt))
    }
  }
  return latest
}

function referenceOf(row: typeof snapshots.$inferSelect): FinancialSourceReference {
  return FinancialSourceReferenceSchema.parse({
    version: 1,
    eventId: row.eventId,
    source: { kind: row.sourceKind, id: row.sourceId },
    consumerId: row.consumerId,
    sourceVersion: row.sourceVersion,
    snapshotHash: row.snapshotHash,
  })
}

async function collectFacts(
  tx: Transaction,
  source: Source,
  consumerId: string,
): Promise<FinancialSourceFacts> {
  if (source.kind === 'payment') {
    const [header] = await tx
      .select({
        id: payments.id,
        status: payments.status,
        subscriptionId: payments.subscriptionId,
        metadata: sql<
          Record<string, unknown>
        >`payments.financial_contract_metadata(${payments.metadata})`,
      })
      .from(payments)
      .where(and(eq(payments.id, source.id), eq(payments.consumerId, consumerId)))
    if (!header || header.subscriptionId) throw new FinancialSourceNotFoundError()
    const contract = readPurchaseContractReference(header.metadata) ?? null
    const unavailable = await sourceCapacity(tx, source)
    const [payment] = unavailable
      ? []
      : await tx
          .select(financialPaymentSelection)
          .from(payments)
          .where(and(eq(payments.id, source.id), eq(payments.consumerId, consumerId)))
    if (!unavailable && !payment) throw new FinancialSourceNotFoundError()
    return {
      source,
      consumerId,
      status: financialPaymentStatus(header.status),
      billingIntervalMonths: null,
      renewalStoppedAt: null,
      purchaseContract: contract,
      ...(unavailable ? { unavailable } : {}),
      captures:
        payment && (payment.status === 'PAID' || payment.status === 'REFUNDED')
          ? [captureOf(payment, true, false)]
          : [],
    }
  }
  const [parent] = await tx
    .select({
      id: subscriptions.id,
      status: subscriptions.status,
      provider: subscriptions.provider,
      currency: subscriptions.currency,
      amountInCents: subscriptions.amountInCents,
      intervalMonths: subscriptions.intervalMonths,
      canceledAt: subscriptions.canceledAt,
      cancellationRecord: subscriptions.cancellationRecord,
      initialPaymentId: subscriptions.initialPaymentId,
      creditMetadata: sql<
        Record<string, unknown>
      >`(select case when octet_length(value::text)<=8192 then value
          else '{"planChangeId":"unavailable"}'::jsonb end from (
        select coalesce(jsonb_object_agg(key,item),'{}'::jsonb) as value
        from jsonb_each(${subscriptions.metadata}) fields(key,item)
        where key in ('planChangeCreditSource','planChangeId')) bounded_credit)`,
      metadata: sql<
        Record<string, unknown>
      >`payments.financial_contract_metadata(${subscriptions.metadata})`,
    })
    .from(subscriptions)
    .where(and(eq(subscriptions.id, source.id), eq(subscriptions.consumerId, consumerId)))
  if (!parent) throw new FinancialSourceNotFoundError()
  if (parent.initialPaymentId !== null) {
    // Validate the bounded role before capacity handling, including an initial child still PENDING.
    // Composite records stay inside PostgreSQL; only the validity bit crosses this boundary.
    const [initial] = await tx.execute<{ valid: boolean }>(sql`
      select payments.initial_payment_owned(s,p) as valid
      from payments.subscriptions s join payments.payments p on p.id=s.initial_payment_id
      where s.id=${parent.id}::uuid`)
    if (initial?.valid !== true)
      throw new ValidationError('A cobrança inicial não corresponde à fonte financeira')
  }
  // Ownership/contract corruption is an error even when the set exceeds its budget.
  const [foreign] = await tx.execute<{ invalid: boolean }>(sql`
    select exists(select 1 from payments.payments p where p.subscription_id=${parent.id}::uuid
      and p.status in ('PAID','REFUNDED') and
      (p.consumer_id is distinct from ${consumerId} or p.provider is distinct from ${parent.provider}
       or p.currency is distinct from ${parent.currency}
       or (p.metadata->'purchaseContractId') is distinct from (select metadata->'purchaseContractId' from payments.subscriptions where id=${parent.id}::uuid)
       or (p.metadata->'purchaseContractHash') is distinct from (select metadata->'purchaseContractHash' from payments.subscriptions where id=${parent.id}::uuid))) as invalid`)
  if (foreign?.invalid) throw new ValidationError('Captura não corresponde à fonte financeira')
  const unavailable = await sourceCapacity(tx, source)
  const children = unavailable
    ? []
    : await tx
        .select({
          payment: financialPaymentSelection,
          ledgerId: subscriptionPaidCycles.providerPaymentId,
        })
        .from(payments)
        .leftJoin(
          subscriptionPaidCycles,
          and(
            eq(subscriptionPaidCycles.subscriptionId, parent.id),
            eq(subscriptionPaidCycles.providerPaymentId, payments.providerPaymentId),
          ),
        )
        .where(
          and(
            eq(payments.subscriptionId, parent.id),
            inArray(payments.status, ['PAID', 'REFUNDED']),
          ),
        )
        .orderBy(asc(payments.id))
        .limit(FINANCIAL_SOURCE_CAPTURE_LIMIT + 1)
  if (children.length > FINANCIAL_SOURCE_CAPTURE_LIMIT)
    throw new ValidationError('Fonte financeira excede o limite de capturas')
  const contract = readPurchaseContractReference(parent.metadata) ?? null
  const cancellation = cancellationRecordFromWire(parent.cancellationRecord)
  const unknownCreditRole =
    parent.initialPaymentId === null &&
    (Object.hasOwn(parent.creditMetadata, 'planChangeCreditSource') ||
      Object.hasOwn(parent.creditMetadata, 'planChangeId'))
  const financing =
    parent.initialPaymentId === null
      ? undefined
      : await readInitialCreditFinancing(tx, {
          subscriptionId: parent.id,
          initialPaymentId: parent.initialPaymentId,
          consumerId,
          metadata: parent.creditMetadata,
        })
  return {
    source,
    consumerId,
    status: parent.status,
    billingIntervalMonths: parent.intervalMonths,
    renewalStoppedAt:
      cancellation?.confirmedAt?.toISOString() ?? parent.canceledAt?.toISOString() ?? null,
    purchaseContract: contract,
    ...(parent.initialPaymentId !== null ? { initialPaymentId: parent.initialPaymentId } : {}),
    ...(unavailable ? { unavailable } : {}),
    captures: children.map(({ payment, ledgerId }) => {
      const childContract = readPurchaseContractReference(payment.metadata) ?? null
      if (
        payment.consumerId !== consumerId ||
        payment.provider !== parent.provider ||
        payment.currency !== parent.currency ||
        canonicalJson(childContract) !== canonicalJson(contract)
      )
        throw new ValidationError('Captura não corresponde à fonte financeira')
      return {
        ...captureOf(payment, ledgerId !== null, true),
        // Old sources do not acquire an initial role by chronology. Reduced cash with an
        // unproven credit role stays unqualified; independent full-price cycles stay separate.
        ...(unknownCreditRole && payment.amountInCents !== parent.amountInCents
          ? { financing: { status: 'unqualified' as const } }
          : {}),
        ...(payment.id === parent.initialPaymentId && financing ? { financing } : {}),
      }
    }),
  }
}

async function sourceCapacity(
  tx: Transaction,
  source: Source,
): Promise<FinancialSourceUnavailableReason | null> {
  const [budget] = await tx.execute<{ reason: string | null }>(sql`
    select payments.financial_source_capacity(${source.kind},${source.id}::uuid) as reason`)
  if (
    !budget ||
    (budget.reason !== null &&
      !FINANCIAL_SOURCE_UNAVAILABLE_REASONS.includes(
        budget.reason as FinancialSourceUnavailableReason,
      ))
  )
    throw new ValidationError('Diagnóstico de capacidade financeira inválido')
  return budget.reason as FinancialSourceUnavailableReason | null
}

function financialPaymentStatus(status: PaymentRow['status']) {
  if (status === 'AUTHORIZED') throw new ValidationError('Situação financeira legada não suportada')
  return status
}

function captureOf(
  payment: FinancialPaymentRow,
  ledgerConfirmed: boolean,
  recurring: boolean,
): FinancialSourceFacts['captures'][number] {
  if (payment.status !== 'PAID' && payment.status !== 'REFUNDED')
    throw new ValidationError('Captura financeira não liquidada')
  if (payment.currency !== 'BRL') throw new ValidationError('Moeda financeira não suportada')
  const cycle = readSubscriptionCycleAccess(payment.cycleAccess)
  const providerReview = readPaymentProviderFinancialReview(
    payment.metadata.providerFinancialReview,
    {
      id: payment.id,
      consumerId: payment.consumerId,
      provider: payment.provider,
      methodType: payment.method,
      providerPaymentId: payment.providerPaymentId,
      txid: payment.txid,
      amountInCents: payment.amountInCents,
      currency: payment.currency,
    },
  )
  const operation = readRefundOperation(payment.metadata.refundOperation)
  const fullRefund = readPaymentFullRefundEvidence(payment.metadata.providerFullRefundEvidence, {
    id: payment.id,
    version: payment.version,
    consumerId: payment.consumerId,
    provider: payment.provider,
    methodType: payment.method,
    providerPaymentId: payment.providerPaymentId,
    txid: payment.txid,
    amountInCents: payment.amountInCents,
    currency: payment.currency,
    status: payment.status,
    paidAt: payment.paidAt,
    metadata: payment.metadata,
  })
  const recordedRefund = payment.metadata.refundedAt
  if (
    recordedRefund !== undefined &&
    (typeof recordedRefund !== 'string' ||
      !Number.isFinite(Date.parse(recordedRefund)) ||
      new Date(recordedRefund).toISOString() !== recordedRefund)
  )
    throw new ValidationError('Instante de estorno registrado inválido')
  if (
    operation &&
    (operation.paymentId !== payment.id ||
      operation.consumerId !== payment.consumerId ||
      operation.amountInCents !== payment.amountInCents.toString() ||
      operation.provider !== payment.provider ||
      operation.currency !== payment.currency ||
      operation.providerPaymentId !== payment.providerPaymentId ||
      operation.txid !== payment.txid ||
      (operation.state === 'SUCCEEDED' || operation.state === 'SUPERSEDED') !==
        (payment.status === 'REFUNDED') ||
      (operation.state === 'SUPERSEDED' && !fullRefund) ||
      (operation.state === 'SUCCEEDED' &&
        !fullRefund &&
        recordedRefund !== undefined &&
        recordedRefund !== operation.completedAt))
  )
    throw new ValidationError('Operação de estorno não corresponde à captura')
  return {
    paymentId: payment.id,
    providerPaymentId: payment.providerPaymentId,
    state: payment.status,
    amountInCents: payment.amountInCents.toString(),
    currency: payment.currency,
    paidAt: payment.paidAt?.toISOString() ?? null,
    refundedAt:
      payment.status === 'REFUNDED'
        ? fullRefund
          ? fullRefund.evidence.refundedAt
          : typeof recordedRefund === 'string'
            ? new Date(recordedRefund).toISOString()
            : operation?.state === 'SUCCEEDED'
              ? operation.completedAt
              : null
        : null,
    billingPeriod: recurring && cycle?.kind === 'VERIFIED_PERIOD' ? cycle.period : null,
    ledgerConfirmed,
    ...(providerReview ? { providerReview } : {}),
  }
}
