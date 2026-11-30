import {
  type FinancialSourceObservation,
  FinancialSourceReferenceSchema,
  FinancialSourceSnapshotSchema,
  verifyFinancialSourceObservation,
} from '@sistemazero/core/commerce'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { type PublicationBinding, PublicationBindingSchema } from '@sistemazero/core/multiplayer'
import { and, eq, sql } from 'drizzle-orm'
import {
  FinancialSourceConflictError,
  FinancialSourceUnavailableError,
} from '../../../domain/entitlement/financial-source.errors'
import type {
  FinancialSourceApplication,
  FinancialSourceApplicationResult,
  FinancialSourceScope,
  FinancialSourceUnitOfWork,
} from '../../../domain/ports/financial-source-transaction.port'
import { lockBillingAccountState } from './billing-owner-lock'
import type { Database } from './db'
import { DrizzleEntitlementRepository } from './entitlement.repository'
import { normalizeFinancialHosting } from './financial-hosting-normalizer'
import { financialEntitlementSourceHeads as heads } from './financial-source-schema'
import { hostingInbox } from './hosting-schema'
import { DrizzlePurchaseContractRepository } from './purchase-contract.repository'
import { projectStudioHosting } from './studio-hosting-policy.repository'

export const FINANCIAL_INBOX_SOURCE = 'payments.entitlement-source'
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/** Storage fence only. Financial normalization and source-specific grants remain application work. */
export class DrizzleFinancialSourceUnitOfWork implements FinancialSourceUnitOfWork {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async run<T>(
    input: FinancialSourceApplication,
    work: (scope: FinancialSourceScope) => Promise<T>,
  ): Promise<FinancialSourceApplicationResult<T>> {
    const owner = IdentityUuidSchema.safeParse(input.accountId)
    if (!owner.success || !/^[a-f0-9]{64}$/.test(input.contractHash))
      throw new FinancialSourceConflictError()
    const requested = FinancialSourceReferenceSchema.safeParse(input.requested)
    if (!requested.success) throw new FinancialSourceUnavailableError()
    // Freeze primitive authority inputs before hashing yields. Verification clones the evidence.
    input = { ...input, requested: requested.data }
    const accountId = owner.data
    const observation = await this.verify(input)
    const reference = observation.reference
    const aggregateId = `${reference.source.kind}:${reference.source.id}`
    const inputHash = await applicationHash({
      accountId,
      contractHash: input.contractHash,
      sourceKind: reference.source.kind,
      sourceId: reference.source.id,
      consumerId: reference.consumerId,
      sourceVersion: reference.sourceVersion,
      eventId: reference.eventId,
      snapshotHash: reference.snapshotHash,
    })
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`set local lock_timeout='1500ms'`)
      await tx.execute(sql`set local statement_timeout='5000ms'`)
      const account = await lockBillingAccountState(tx, accountId)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-financial-source:${reference.source.kind}:${reference.source.id}`},0))`,
      )
      // Older grant paths already serialize contract ownership on this exact fence.
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`members-purchase-contract:${reference.source.kind}:${reference.source.id}`},0))`,
      )
      // Waiting for either account or source locks must not extend an old proof.
      await this.verify({ ...input, observation })
      const contracts = new DrizzlePurchaseContractRepository(tx)
      // Check the historical owner even when deletion skips the application callback.
      const existingContract = await contracts.find(accountId, reference.source)
      if (existingContract && existingContract.contractHash !== input.contractHash)
        throw new FinancialSourceConflictError()
      const [head] = await tx
        .select()
        .from(heads)
        .where(
          and(eq(heads.sourceKind, reference.source.kind), eq(heads.sourceId, reference.source.id)),
        )
        .for('update')
      if (head) {
        await validateStoredHead(head)
        if (
          head.accountId !== accountId ||
          head.consumerId !== reference.consumerId ||
          head.contractHash !== input.contractHash ||
          canonicalJson(head.snapshot.facts.purchaseContract) !==
            canonicalJson(observation.snapshot.facts.purchaseContract)
        )
          throw new FinancialSourceConflictError()
        if (
          head.sourceVersion === reference.sourceVersion &&
          (head.eventId !== reference.eventId ||
            head.snapshotHash !== reference.snapshotHash ||
            head.inputHash !== inputHash)
        )
          throw new FinancialSourceConflictError()
      }
      const [receipt] = await tx
        .select()
        .from(hostingInbox)
        .where(eq(hostingInbox.eventId, reference.eventId))
      if (
        receipt &&
        (receipt.source !== FINANCIAL_INBOX_SOURCE ||
          receipt.aggregateId !== aggregateId ||
          receipt.sourceVersion !== reference.sourceVersion ||
          receipt.payloadHash !== inputHash)
      )
        throw new FinancialSourceConflictError()
      const now = this.now()
      if (!receipt)
        await tx.insert(hostingInbox).values({
          eventId: reference.eventId,
          source: FINANCIAL_INBOX_SOURCE,
          aggregateId,
          sourceVersion: reference.sourceVersion,
          payloadHash: inputHash,
          receivedAt: now,
        })
      const deletionFencedAt = head?.deletionFencedAt ?? account.deletionFencedAt
      if (head && head.sourceVersion > reference.sourceVersion) {
        if (deletionFencedAt && !head.deletionFencedAt)
          await tx
            .update(heads)
            .set({ deletionFencedAt, updatedAt: now })
            .where(eq(heads.eventId, head.eventId))
        await completeReceipt(tx, reference.eventId, 'obsolete', now)
        return {
          outcome: deletionFencedAt ? 'account-deleted' : 'obsolete',
          sourceVersion: head.sourceVersion,
        }
      }
      const sameVersion = head?.sourceVersion === reference.sourceVersion
      const observedAt = new Date(observation.observedAt)
      // A newer financial version replaces its lease. Only equal facts can reuse
      // a later observation from another in-flight reader of that same version.
      const sourceObservedAt =
        sameVersion && head && head.sourceObservedAt > observedAt
          ? head.sourceObservedAt
          : observedAt
      const values = {
        sourceKind: reference.source.kind,
        sourceId: reference.source.id,
        accountId,
        consumerId: reference.consumerId,
        sourceVersion: reference.sourceVersion,
        eventId: reference.eventId,
        snapshotHash: reference.snapshotHash,
        inputHash,
        contractHash: input.contractHash,
        snapshot: observation.snapshot,
        sourceObservedAt,
        deletionFencedAt,
        createdAt: head?.createdAt ?? now,
        updatedAt: now,
      }
      if (head)
        await tx
          .update(heads)
          .set(values)
          .where(
            and(
              eq(heads.sourceKind, reference.source.kind),
              eq(heads.sourceId, reference.source.id),
            ),
          )
      else await tx.insert(heads).values(values)
      if (deletionFencedAt) {
        await completeReceipt(tx, reference.eventId, 'obsolete', now)
        return { outcome: 'account-deleted', sourceVersion: reference.sourceVersion }
      }
      const scope: FinancialSourceScope = Object.freeze({
        accountId,
        source: Object.freeze({ ...reference.source }),
        observation: freezeObservation(observation),
        hosting: Object.freeze({
          normalize: async () => normalizeFinancialHosting(tx, scope, () => this.now()),
          project: async (rawBinding: PublicationBinding) => {
            const binding = PublicationBindingSchema.parse(rawBinding)
            if (binding.accountId !== accountId) throw new FinancialSourceConflictError()
            return projectStudioHosting(tx, binding, () => this.now())
          },
        }),
        entitlements: new DrizzleEntitlementRepository(tx),
        contracts,
      })
      await tx.execute(sql`select set_config('members.financial_source_event_id',${reference.eventId},true),
        set_config('members.entitlement_admin_action_id','',true)`)
      const value = await work(scope)
      const contract = await scope.contracts.find(accountId, reference.source)
      if (!contract || contract.contractHash !== input.contractHash)
        throw new FinancialSourceConflictError()
      // A long local application cannot commit a grant based on an expired lease.
      await this.verify({ ...input, observation })
      await completeReceipt(tx, reference.eventId, 'applied', this.now())
      return {
        outcome: sameVersion ? 'refreshed' : 'applied',
        sourceVersion: reference.sourceVersion,
        value,
      }
    })
  }

  private now() {
    const now = new Date(this.clock().getTime())
    if (!Number.isFinite(now.getTime())) throw new FinancialSourceUnavailableError()
    return now
  }
  private async verify(input: FinancialSourceApplication): Promise<FinancialSourceObservation> {
    try {
      return await verifyFinancialSourceObservation(input.observation, {
        requested: input.requested,
        expectedConsumerId: input.expectedConsumerId,
        clock: () => this.now(),
      })
    } catch {
      throw new FinancialSourceUnavailableError()
    }
  }
}

/** Fixed wire shape: copy and freeze every nested object/array without assertions or generic casts. */
function freezeObservation(value: FinancialSourceObservation) {
  return Object.freeze({
    ...value,
    reference: Object.freeze({
      ...value.reference,
      source: Object.freeze({ ...value.reference.source }),
    }),
    snapshot: Object.freeze({
      ...value.snapshot,
      facts: Object.freeze({
        ...value.snapshot.facts,
        source: Object.freeze({ ...value.snapshot.facts.source }),
        purchaseContract: value.snapshot.facts.purchaseContract
          ? Object.freeze({ ...value.snapshot.facts.purchaseContract })
          : null,
        captures: Object.freeze(
          value.snapshot.facts.captures.map((capture) =>
            Object.freeze({
              ...capture,
              billingPeriod: capture.billingPeriod
                ? Object.freeze({ ...capture.billingPeriod })
                : null,
            }),
          ),
        ),
      }),
    }),
  })
}

async function applicationHash(value: {
  accountId: string
  contractHash: string
  sourceKind: string
  sourceId: string
  consumerId: string
  sourceVersion: number
  eventId: string
  snapshotHash: string
}) {
  return sha256Hex(canonicalJson({ version: 1, ...value }))
}

async function validateStoredHead(head: typeof heads.$inferSelect) {
  const parsed = FinancialSourceSnapshotSchema.safeParse(head.snapshot)
  if (
    !parsed.success ||
    parsed.data.sourceVersion !== head.sourceVersion ||
    parsed.data.facts.source.kind !== head.sourceKind ||
    parsed.data.facts.source.id !== head.sourceId ||
    parsed.data.facts.consumerId !== head.consumerId ||
    (await sha256Hex(canonicalJson(parsed.data))) !== head.snapshotHash ||
    (await applicationHash({
      accountId: head.accountId,
      contractHash: head.contractHash,
      sourceKind: head.sourceKind,
      sourceId: head.sourceId,
      consumerId: head.consumerId,
      sourceVersion: head.sourceVersion,
      eventId: head.eventId,
      snapshotHash: head.snapshotHash,
    })) !== head.inputHash
  )
    throw new FinancialSourceConflictError()
}

async function completeReceipt(
  tx: Transaction,
  eventId: string,
  outcome: 'applied' | 'obsolete',
  at: Date,
) {
  const [known] = await tx.select().from(hostingInbox).where(eq(hostingInbox.eventId, eventId))
  if (!known) throw new FinancialSourceConflictError()
  // The first committed outcome is history. A later obsolete replay cannot rewrite it.
  if (known.processedAt) return
  await tx
    .update(hostingInbox)
    .set({ processedAt: at, outcome })
    .where(eq(hostingInbox.eventId, eventId))
}
