import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, eq, isNull, or, sql } from 'drizzle-orm'
import {
  AcceptedPurchaseConflictError,
  type AcceptedPurchaseReservation,
  type AcceptedPurchasesPort,
  captureAcceptedPurchase,
  checkAcceptedPurchaseSource,
  type StoredAcceptedPurchase,
} from '../server/accepted-purchase'
import type { Database } from './client'
import { acceptedPurchaseContracts, leadPayments, leads } from './schema'

type Executor = Pick<Database, 'select' | 'insert' | 'update' | 'execute' | 'transaction'>
type Row = typeof acceptedPurchaseContracts.$inferSelect
async function fromRow(row: Row): Promise<StoredAcceptedPurchase> {
  const captured = await captureAcceptedPurchase({
    leadId: row.leadId,
    idempotencyKey: row.idempotencyKey,
    kind: row.kind,
    requestHash: row.requestHash,
    context: row.context,
  })
  if (row.id !== captured.id || row.contextHash !== captured.contextHash)
    throw new AcceptedPurchaseConflictError()
  return {
    ...captured.proposal,
    id: row.id,
    contextHash: row.contextHash,
    capturedAt: new Date(row.capturedAt.getTime()),
    paymentId: row.paymentId,
    subscriptionId: row.subscriptionId,
    buyer:
      row.buyerAccountId && row.buyerRegisteredAt && row.buyerIsNew !== null
        ? {
            accountId: row.buyerAccountId,
            created: row.buyerIsNew,
            registeredAt: new Date(row.buyerRegisteredAt.getTime()),
          }
        : null,
    membersGrantedAt: row.membersGrantedAt ? new Date(row.membersGrantedAt.getTime()) : null,
  }
}
/** The complete accepted definition is durable before an external payment can exist. */
export class DrizzleAcceptedPurchaseRepository implements AcceptedPurchasesPort {
  constructor(private readonly db: Executor) {}
  async bindAcceptedPurchaseBuyer(input: { id: string; accountId: string; created: boolean }) {
    const id = IdentityUuidSchema.parse(input.id),
      accountId = IdentityUuidSchema.parse(input.accountId)
    if (typeof input.created !== 'boolean') throw new AcceptedPurchaseConflictError()
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const [row] = await tx
        .select()
        .from(acceptedPurchaseContracts)
        .where(eq(acceptedPurchaseContracts.id, id))
        .for('update')
      if (
        !row ||
        row.paymentId === null ||
        (row.context.buyerAccountId !== undefined && row.context.buyerAccountId !== accountId) ||
        (row.buyerAccountId !== null && row.buyerAccountId !== accountId)
      )
        throw new AcceptedPurchaseConflictError()
      if (row.buyerAccountId) return fromRow(row)
      const [saved] = await tx
        .update(acceptedPurchaseContracts)
        .set({
          buyerAccountId: accountId,
          buyerIsNew: input.created,
          buyerRegisteredAt: sql`greatest(${acceptedPurchaseContracts.capturedAt},clock_timestamp())`,
        })
        .where(eq(acceptedPurchaseContracts.id, id))
        .returning()
      if (!saved) throw new AcceptedPurchaseConflictError()
      return fromRow(saved)
    })
  }
  async markAcceptedPurchaseGranted(input: { id: string; accountId: string }) {
    const id = IdentityUuidSchema.parse(input.id),
      accountId = IdentityUuidSchema.parse(input.accountId)
    const [row] = await this.db
      .update(acceptedPurchaseContracts)
      .set({
        membersGrantedAt: sql`greatest(${acceptedPurchaseContracts.buyerRegisteredAt},clock_timestamp())`,
      })
      .where(
        and(
          eq(acceptedPurchaseContracts.id, id),
          eq(acceptedPurchaseContracts.buyerAccountId, accountId),
          isNull(acceptedPurchaseContracts.membersGrantedAt),
        ),
      )
      .returning()
    if (!row) {
      const stored = await this.acceptedPurchase(id)
      if (stored?.buyer?.accountId !== accountId || !stored.membersGrantedAt)
        throw new AcceptedPurchaseConflictError()
    }
  }
  async reserveAcceptedPurchase(input: AcceptedPurchaseReservation) {
    const captured = await captureAcceptedPurchase(input),
      proposal = captured.proposal
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`funnel-accepted-purchase:${proposal.idempotencyKey}`},0))`,
      )
      await tx
        .insert(acceptedPurchaseContracts)
        .values({ ...proposal, id: captured.id, contextHash: captured.contextHash })
        .onConflictDoNothing()
      const [row] = await tx
        .select()
        .from(acceptedPurchaseContracts)
        .where(eq(acceptedPurchaseContracts.idempotencyKey, proposal.idempotencyKey))
        .for('update')
      if (!row) throw new AcceptedPurchaseConflictError()
      const stored = await fromRow(row)
      if (
        stored.id !== captured.id ||
        stored.contextHash !== captured.contextHash ||
        stored.leadId !== proposal.leadId ||
        stored.requestHash !== proposal.requestHash ||
        stored.kind !== proposal.kind
      )
        throw new AcceptedPurchaseConflictError()
      return stored
    })
  }
  async acceptedPurchase(id: string) {
    const checked = IdentityUuidSchema.safeParse(id)
    if (!checked.success) return null
    const [row] = await this.db
      .select()
      .from(acceptedPurchaseContracts)
      .where(eq(acceptedPurchaseContracts.id, checked.data))
      .limit(1)
    return row ? fromRow(row) : null
  }
  async acceptedPurchaseForSubscription(subscriptionId: string) {
    if (!subscriptionId || subscriptionId.length > 100) throw new AcceptedPurchaseConflictError()
    const [row] = await this.db
      .select()
      .from(acceptedPurchaseContracts)
      .where(eq(acceptedPurchaseContracts.subscriptionId, subscriptionId))
      .limit(1)
    return row ? fromRow(row) : null
  }
  async acceptedPurchaseForPayment(paymentId: string) {
    const checked = IdentityUuidSchema.safeParse(paymentId)
    if (!checked.success) return null
    const [row] = await this.db
      .select({ purchase: acceptedPurchaseContracts, leadId: leadPayments.leadId })
      .from(leadPayments)
      .innerJoin(
        acceptedPurchaseContracts,
        eq(acceptedPurchaseContracts.id, leadPayments.purchaseContractId),
      )
      .where(eq(leadPayments.paymentId, checked.data))
      .limit(1)
    if (!row) return null
    if (
      row.leadId !== row.purchase.leadId ||
      !row.purchase.paymentId ||
      (row.purchase.kind !== 'subscription' && row.purchase.paymentId !== checked.data)
    )
      throw new AcceptedPurchaseConflictError()
    return fromRow(row.purchase)
  }
  async recordAcceptedPurchaseSource(input: {
    id: string
    leadId: string
    paymentId?: string
    subscriptionId?: string
  }) {
    const identity = IdentityUuidSchema.safeParse(input.id),
      lead = IdentityUuidSchema.safeParse(input.leadId)
    if (!identity.success || !lead.success) throw new AcceptedPurchaseConflictError()
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const [row] = await tx
        .select()
        .from(acceptedPurchaseContracts)
        .where(eq(acceptedPurchaseContracts.id, identity.data))
        .for('update')
      if (!row || row.leadId !== lead.data) throw new AcceptedPurchaseConflictError()
      const source = checkAcceptedPurchaseSource(input, await fromRow(row))
      const [saved] = await tx
        .update(acceptedPurchaseContracts)
        .set({
          paymentId: source.paymentId ?? row.paymentId,
          subscriptionId: source.subscriptionId ?? row.subscriptionId,
        })
        .where(eq(acceptedPurchaseContracts.id, row.id))
        .returning()
      if (!saved) throw new AcceptedPurchaseConflictError()
      const context = saved.context
      if (source.subscriptionId)
        await tx
          .update(leads)
          .set({
            subscriptionId: source.subscriptionId,
            subscriptionIntervalMonths: context.offerSnapshot.billingIntervalMonths,
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(leads.id, saved.leadId),
              or(isNull(leads.paidAt), eq(leads.subscriptionId, source.subscriptionId)),
            ),
          )
      if (source.paymentId) {
        await saveAcceptedInvoice(tx, saved, source.paymentId)
        await tx
          .update(leads)
          .set({ paymentId: source.paymentId, updatedAt: new Date() })
          .where(
            and(
              eq(leads.id, saved.leadId),
              or(isNull(leads.paidAt), eq(leads.paymentId, source.paymentId)),
            ),
          )
      }
      return fromRow(saved)
    })
  }
  async recordAcceptedCyclePayment(input: {
    id: string
    leadId: string
    paymentId: string
    subscriptionId: string
  }) {
    const id = IdentityUuidSchema.parse(input.id),
      leadId = IdentityUuidSchema.parse(input.leadId),
      paymentId = IdentityUuidSchema.parse(input.paymentId),
      subscriptionId = IdentityUuidSchema.parse(input.subscriptionId)
    await this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const [row] = await tx
        .select()
        .from(acceptedPurchaseContracts)
        .where(eq(acceptedPurchaseContracts.id, id))
        .for('update')
      if (
        row?.kind !== 'subscription' ||
        row.leadId !== leadId ||
        row.subscriptionId !== subscriptionId ||
        row.paymentId === null
      )
        throw new AcceptedPurchaseConflictError()
      await fromRow(row)
      await saveAcceptedInvoice(tx, row, paymentId)
    })
  }
}

async function saveAcceptedInvoice(
  tx: Pick<Executor, 'select' | 'insert' | 'update'>,
  saved: Row,
  paymentId: string,
) {
  const context = saved.context
  const invoice = {
    paymentId: paymentId,
    leadId: saved.leadId,
    purchaseContractId: saved.id,
    couponCode: paymentId === saved.paymentId ? context.offerSnapshot.couponCode : null,
    offerRef: context.offerRef,
    customerName: context.nome ?? null,
    customerEmail: context.email ?? null,
    customerPhone: context.telefone ?? null,
    customerDocument: context.document ?? null,
    accessPeriodMonths: context.accessPeriodMonths ?? null,
    offerSnapshot: context.offerSnapshot,
  }
  await tx.insert(leadPayments).values(invoice).onConflictDoNothing()
  const [previous] = await tx
    .select()
    .from(leadPayments)
    .where(eq(leadPayments.paymentId, paymentId))
    .for('update')
  if (
    !previous ||
    previous.leadId !== saved.leadId ||
    (previous.purchaseContractId !== null && previous.purchaseContractId !== saved.id) ||
    (previous.offerSnapshot !== null &&
      canonicalJson(previous.offerSnapshot) !== canonicalJson(context.offerSnapshot)) ||
    [
      [previous.offerRef, invoice.offerRef],
      [previous.customerName, invoice.customerName],
      [previous.customerEmail, invoice.customerEmail],
      [previous.customerPhone, invoice.customerPhone],
      [previous.customerDocument, invoice.customerDocument],
    ].some(([recorded, expected]) => recorded !== null && recorded !== expected)
  )
    throw new AcceptedPurchaseConflictError()
  if (previous.purchaseContractId === null)
    await tx.update(leadPayments).set(invoice).where(eq(leadPayments.paymentId, paymentId))
}
