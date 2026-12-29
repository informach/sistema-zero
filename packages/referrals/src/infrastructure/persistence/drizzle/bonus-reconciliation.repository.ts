import { ReferralBonusPaymentFactSchema } from '@sistemazero/core/commerce/family-refund-attribution'
import { BonusReconciliationViewSchema } from '@sistemazero/core/referrals/bonus-reconciliation'
import { and, asc, eq, gt, inArray, sql } from 'drizzle-orm'
import {
  BonusBasisContextSchema,
  BonusConflictError,
  BonusLedgerDataSchema,
  type BonusLedgerEntry,
  BonusUnavailableError,
  basisContext,
  bonusHash,
  bonusView,
} from '../../../domain/bonus-reconciliation'
import type { CurrentBonusAdminAuthority } from '../../../domain/current-bonus-admin-authority'
import type {
  BonusAction,
  BonusFinancialEvidence,
  BonusReconciliationRepository,
} from '../../../domain/ports/bonus-reconciliation.port'
import type { Database } from './db'
import { conversionBonusEntries, conversions } from './schema'

type EntryRow = typeof conversionBonusEntries.$inferSelect
const entry = (row: EntryRow): BonusLedgerEntry => ({
  sequence: row.sequence.toString(),
  key: row.entryKey,
  data: BonusLedgerDataSchema.parse(row.data),
  createdAt: row.createdAt,
})
const actionData = (action: BonusAction) =>
  BonusLedgerDataSchema.parse({ kind: action.kind, actorId: action.actorId, ...action.command })

export class DrizzleBonusReconciliationRepository implements BonusReconciliationRepository {
  constructor(private readonly db: Database) {}
  async findPayment(id: string) {
    const [row] = await this.db
      .select({ paymentId: conversions.paymentId })
      .from(conversions)
      .where(eq(conversions.id, id))
    return row?.paymentId ?? null
  }
  async listCandidates(after: string | null, limit: number) {
    return this.db
      .select({
        id: conversions.id,
        paymentId: conversions.paymentId,
        status: conversions.status,
        ambassadorId: conversions.ambassadorId,
        notifiedAt: conversions.notifiedAt,
      })
      .from(conversions)
      .where(
        and(
          inArray(conversions.status, ['pending', 'eligible', 'paid']),
          after ? gt(conversions.id, after) : undefined,
        ),
      )
      .orderBy(asc(conversions.id))
      .limit(limit)
  }
  async replay(id: string, action: BonusAction) {
    const [row] = await this.db
      .select()
      .from(conversionBonusEntries)
      .where(eq(conversionBonusEntries.operationId, action.command.operationId))
    if (!row) return null
    if (
      row.conversionId !== id ||
      bonusHash(row.data) !== bonusHash(actionData(action)) ||
      !row.receipt
    )
      throw new BonusConflictError()
    return BonusReconciliationViewSchema.parse(row.receipt)
  }
  async views(ids: readonly string[]) {
    const results = new Map<string, ReturnType<typeof bonusView>>()
    if (!ids.length) return results
    if (ids.length > 100) throw new BonusConflictError()
    await this.db.transaction(
      async (tx) => {
        const rows = await tx
          .select()
          .from(conversions)
          .where(inArray(conversions.id, [...ids]))
        const facts = await tx
          .select()
          .from(conversionBonusEntries)
          .where(inArray(conversionBonusEntries.conversionId, [...ids]))
          .orderBy(asc(conversionBonusEntries.sequence))
        for (const row of rows)
          results.set(
            row.id,
            bonusView({
              ...row,
              context: row.bonusBasisContext
                ? BonusBasisContextSchema.parse(row.bonusBasisContext)
                : null,
              entries: facts.filter((f) => f.conversionId === row.id).map(entry),
            }),
          )
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    return results
  }
  async history(id: string) {
    return (
      await this.db
        .select()
        .from(conversionBonusEntries)
        .where(eq(conversionBonusEntries.conversionId, id))
        .orderBy(asc(conversionBonusEntries.sequence))
    ).map(entry)
  }

  async apply(
    paymentId: string,
    inputEvidence: BonusFinancialEvidence,
    options: {
      mature?: boolean
      action?: BonusAction
      conversionId?: string
      authority?: CurrentBonusAdminAuthority
    } = {},
  ) {
    if (options.action) {
      if (!options.authority || !options.conversionId) throw new BonusUnavailableError()
      options.authority.assertFor(
        options.action.actorId,
        options.conversionId,
        options.action.kind,
        options.action.command,
      )
    }
    const evidence = options.authority ? options.authority.clip(inputEvidence) : inputEvidence
    const currentFact = evidence.facts.find((f) => f.paymentId === paymentId)
    if (!currentFact) throw new BonusUnavailableError()
    const fact = ReferralBonusPaymentFactSchema.parse(currentFact)
    evidence.assertCurrent()
    try {
      const result = await this.db.transaction(async (tx) => {
        const beforeSql = async () => {
          const remaining = Date.parse(evidence.validUntil) - evidence.assertCurrent()
          if (remaining < 1) throw new BonusUnavailableError()
          await tx.execute(
            sql`select set_config('statement_timeout', ${`${Math.floor(remaining)}ms`}, true), set_config('lock_timeout', ${`${Math.floor(remaining)}ms`}, true)`,
          )
          evidence.assertCurrent()
        }
        await beforeSql()
        await tx.execute(
          sql`select set_config('referrals.bonus_source_checked_at', ${evidence.checkedAt}, true), set_config('referrals.bonus_source_valid_until', ${evidence.validUntil}, true)`,
        )
        await beforeSql()
        const [row] = await tx
          .select()
          .from(conversions)
          .where(eq(conversions.paymentId, paymentId))
          .for('update')
        evidence.assertCurrent()
        if (!row) return null
        if (options.conversionId && options.conversionId !== row.id) throw new BonusConflictError()
        await beforeSql()
        const history = await tx
          .select()
          .from(conversionBonusEntries)
          .where(eq(conversionBonusEntries.conversionId, row.id))
          .orderBy(asc(conversionBonusEntries.sequence))
        let entries = history.map(entry)
        const context = row.bonusBasisContext
          ? BonusBasisContextSchema.parse(row.bonusBasisContext)
          : basisContext(fact)
        const source = entries.findLast((e) => e.data.kind === 'source')
        if (
          source?.data.kind === 'source' &&
          (fact.version === null || (source.data.fact.version ?? -1) > fact.version)
        )
          throw new BonusConflictError()
        if (
          fact.resolution === 'found' &&
          (BigInt(fact.amountCents ?? '-1') !== row.amountCents ||
            (row.bonusBasisContext && bonusHash(context) !== bonusHash(basisContext(fact))))
        )
          throw new BonusConflictError()
        if (options.action) {
          const previous = history.find(
            (e) => e.operationId === options.action?.command.operationId,
          )
          if (previous) {
            if (
              bonusHash(previous.data) !== bonusHash(actionData(options.action)) ||
              !previous.receipt
            )
              throw new BonusConflictError()
            return {
              id: row.id,
              view: BonusReconciliationViewSchema.parse(previous.receipt),
              promoted: false,
            }
          }
        }
        const add = async (key: string, data: BonusLedgerEntry['data']) => {
          const old = entries.find((e) => e.key === key)
          if (old) {
            if (bonusHash(old.data) !== bonusHash(data)) throw new BonusConflictError()
            return
          }
          await beforeSql()
          const [saved] = await tx
            .insert(conversionBonusEntries)
            .values({ conversionId: row.id, entryKey: key, data })
            .returning()
          if (!saved) throw new BonusConflictError()
          evidence.assertCurrent()
          entries.push(entry(saved))
        }
        if (
          source?.data.kind === 'source' &&
          source.data.fact.version === fact.version &&
          bonusHash(source.data.fact) !== bonusHash(fact)
        )
          throw new BonusConflictError()
        for (const recorded of entries.filter((e) => e.data.kind === 'refund')) {
          if (recorded.data.kind !== 'refund') continue
          const receipt = recorded.data
          if (receipt.refundId.startsWith('full:')) {
            if (fact.status !== 'REFUNDED') throw new BonusConflictError()
          } else {
            const terminal = fact.partialRefunds.find((r) => r.id === receipt.refundId)
            if (!terminal || bonusHash(terminal) !== receipt.hash) throw new BonusConflictError()
          }
        }
        for (const refund of fact.partialRefunds) {
          if (!['SUCCEEDED', 'REJECTED'].includes(refund.state)) continue
          await add(`refund:${fact.consumerId}:${refund.id}`, {
            kind: 'refund',
            refundId: refund.id,
            consumerId: fact.consumerId ?? '',
            hash: bonusHash(refund),
          })
        }
        if (fact.status === 'REFUNDED')
          await add(`refund:${fact.consumerId}:full:${paymentId}`, {
            kind: 'refund',
            refundId: `full:${paymentId}`,
            consumerId: fact.consumerId ?? '',
            hash: bonusHash({ paymentId, consumerId: fact.consumerId, full: true }),
          })
        if (source?.data.kind !== 'source' || bonusHash(source.data.fact) !== bonusHash(fact)) {
          await add(`source:${fact.version ?? 'absent'}:${bonusHash(fact)}`, {
            kind: 'source',
            fact,
            hash: bonusHash(fact),
            checkedAt: evidence.checkedAt,
          })
        }
        if (!row.bonusBasisContext && context) {
          await beforeSql()
          await tx
            .update(conversions)
            .set({ bonusBasisContext: context })
            .where(eq(conversions.id, row.id))
        }
        const viewOf = () => bonusView({ ...row, context, entries })
        let view = viewOf()
        let promoted = false
        if (options.action) {
          const action = options.action
          if (action.command.expectedLedgerVersion !== view.ledgerVersion)
            throw new BonusConflictError()
          const data = actionData(action)
          if (action.kind === 'payment') {
            if (
              row.status !== 'eligible' ||
              view.reviewState !== 'ready' ||
              view.effectiveBonusCents !== action.command.expectedBonusCents ||
              view.effectiveBonusCents <= 0
            )
              throw new BonusConflictError()
            row.paidBonusCents = view.effectiveBonusCents
            row.status = 'paid'
            await beforeSql()
            await tx
              .update(conversions)
              .set({
                status: 'paid',
                paidBonusCents: row.paidBonusCents,
                paidMarkedAt: sql`clock_timestamp()`,
                paidMarkedBy: action.actorId,
                note: action.command.reference,
                updatedAt: sql`clock_timestamp()`,
              })
              .where(eq(conversions.id, row.id))
          } else if (action.kind === 'settlement') {
            if (
              view.reviewState !== 'ready' ||
              view.contractualOutstandingCents === null ||
              action.command.amountCents > view.contractualOutstandingCents
            )
              throw new BonusConflictError()
          } else {
            if (
              view.reviewState !== 'needs_review' ||
              fact.status !== 'PAID' ||
              action.command.agreedNetBonusCents > row.bonusCents
            )
              throw new BonusConflictError()
            const ids = fact.partialRefunds
              .filter(
                (r) => r.state === 'SUCCEEDED' && r.attribution?.qualification !== 'qualified',
              )
              .map((r) => r.id)
              .sort()
            if (
              !ids.length ||
              JSON.stringify(ids) !== JSON.stringify([...action.command.refundIds].sort())
            )
              throw new BonusConflictError()
          }
          await beforeSql()
          const nextRows = await tx.execute<{ value: string }>(
            sql`select nextval(pg_get_serial_sequence('referrals.conversion_bonus_reconciliation_entries','sequence'))::text as value`,
          )
          const sequence = nextRows[0]?.value
          if (!sequence) throw new BonusConflictError()
          const actionEntry = {
            sequence,
            key: `action:${action.command.operationId}`,
            data,
            createdAt: new Date(evidence.assertCurrent()),
          }
          entries = [...entries, actionEntry]
          view = viewOf()
          if (action.kind === 'legacy_review' && view.reviewState !== 'ready')
            throw new BonusConflictError()
          await beforeSql()
          await tx.insert(conversionBonusEntries).values({
            sequence: BigInt(sequence),
            conversionId: row.id,
            entryKey: actionEntry.key,
            operationId: action.command.operationId,
            data,
            receipt: view,
          })
        } else if (
          options.mature &&
          row.status === 'pending' &&
          row.maturesAt.getTime() <= evidence.assertCurrent() &&
          view.reviewState === 'ready' &&
          (view.effectiveBonusCents ?? 0) > 0
        ) {
          await beforeSql()
          const promotedRows = await tx
            .update(conversions)
            .set({
              status: 'eligible',
              eligibleAt: sql`clock_timestamp()`,
              updatedAt: sql`clock_timestamp()`,
            })
            .where(
              and(eq(conversions.id, row.id), sql`${conversions.maturesAt} <= clock_timestamp()`),
            )
            .returning({ id: conversions.id })
          promoted = promotedRows.length > 0
        }
        // Deferred work can run after a window trigger during COMMIT. Flush it while
        // the caller can still reject and roll back the entire transaction.
        await beforeSql()
        await tx.execute(sql`set constraints all immediate`)
        await beforeSql()
        evidence.assertCurrent()
        return { id: row.id, view, promoted }
      })
      evidence.assertCurrent()
      return result
    } catch (error) {
      if (error instanceof BonusConflictError || error instanceof BonusUnavailableError) throw error
      throw new BonusUnavailableError()
    }
  }
}
