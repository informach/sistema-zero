import { randomUUID } from 'node:crypto'
import { FinancialSourceReferenceSchema } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { captureEntitlementAccessReconciliation } from '../../../domain/entitlement/entitlement-access-reconciliation'
import {
  assertEntitlementAccessSnapshot,
  EntitlementAccessConflictError,
  EntitlementAccessProposalSchema,
  type EntitlementAccessSnapshot,
  prepareEntitlementAccessSnapshot,
} from '../../../domain/entitlement/entitlement-access-state'
import { lockBillingAccount } from './billing-owner-lock'
import type { Database } from './db'
import { DrizzleEntitlementAccessDefinitionStore } from './entitlement-access-definition.store'
import {
  entitlementAccessHeads as heads,
  entitlementAccessSnapshots as snapshots,
} from './entitlement-access-head-schema'
import { entitlementAccessReconciliations as reconciliations } from './entitlement-access-reconciliation-schema'
import { entitlements } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const MAX_ENTITLEMENTS = 130

function proofColumns(snapshot: EntitlementAccessSnapshot) {
  const { proposal } = snapshot,
    { binding, financial } = proposal
  const admin = proposal.dependencies.find((entry) => entry.kind === 'admin')
  const policy = proposal.dependencies.find((entry) => entry.kind === 'course-policy')
  const normalizer = proposal.dependencies.find((entry) => entry.kind === 'normalizer')
  if (!admin || !policy || !normalizer || normalizer.version === null)
    throw new EntitlementAccessConflictError()
  return {
    entitlementId: binding.entitlementId,
    accountId: binding.accountId,
    productId: binding.productId,
    sourceKind: financial.reference.source.kind,
    sourceId: financial.reference.source.id,
    revision: snapshot.revision,
    eventId: snapshot.eventId,
    financialVersion: financial.reference.sourceVersion,
    financialInputHash: financial.inputHash,
    originalSnapshotHash: binding.snapshotHash,
    contractHash: binding.contractHash,
    bindingHash: snapshot.bindingHash,
    dependencyHash: snapshot.dependencyHash,
    contentHash: snapshot.contentHash,
    snapshotHash: snapshot.snapshotHash,
    licensedDefinitionHash: proposal.licensed.hash,
    manualDefinitionHash: proposal.manual?.hash ?? null,
    adminVersion: admin.version,
    coursePolicyVersion: policy.version,
    normalizerVersion: normalizer.version,
    normalizerHash: normalizer.hash,
  }
}

/** Private capability of the owning financial/Admin transaction. No network or independent commit. */
export class DrizzleEntitlementAccessStore {
  private readonly accountId: string
  private readonly source: ReturnType<typeof FinancialSourceReferenceSchema.shape.source.parse>
  constructor(
    private readonly tx: Transaction,
    context: { accountId: string; source: unknown },
    private readonly clock: () => Date,
  ) {
    this.accountId = IdentityUuidSchema.parse(context.accountId)
    this.source = FinancialSourceReferenceSchema.shape.source.parse(context.source)
  }

  async readMany(rawIds: readonly string[]) {
    const ids = this.ids(rawIds)
    await this.lock(ids)
    return this.current(ids)
  }

  async writeAll(rawProposals: readonly unknown[], definitions: readonly unknown[]) {
    if (rawProposals.length > MAX_ENTITLEMENTS) throw new EntitlementAccessConflictError()
    const proposals = rawProposals
      .map((raw) => {
        const parsed = EntitlementAccessProposalSchema.safeParse(raw)
        if (
          !parsed.success ||
          parsed.data.binding.accountId !== this.accountId ||
          canonicalJson(parsed.data.financial.reference.source) !== canonicalJson(this.source)
        )
          throw new EntitlementAccessConflictError()
        return parsed.data
      })
      .sort((a, b) => a.binding.entitlementId.localeCompare(b.binding.entitlementId))
    const ids = this.ids(proposals.map((entry) => entry.binding.entitlementId))
    const rows = await this.lock(ids)
    const now = new Date(this.clock().getTime())
    if (
      !Number.isFinite(now.getTime()) ||
      now.getUTCFullYear() < 100 ||
      now.getUTCFullYear() > 9999
    )
      throw new EntitlementAccessConflictError()
    const previous = await this.current(ids)
    const prepared = proposals.map((proposal) =>
      prepareEntitlementAccessSnapshot(
        proposal,
        previous.get(proposal.binding.entitlementId) ?? null,
        randomUUID(),
        now.toISOString(),
      ),
    )
    const actual = new Map(rows.map((row) => [row.id, row])),
      receipts = prepared.map(({ snapshot }) =>
        captureEntitlementAccessReconciliation(
          actual.get(snapshot.proposal.binding.entitlementId),
          snapshot,
          now.toISOString(),
        ),
      )
    const sealed = await new DrizzleEntitlementAccessDefinitionStore(this.tx).sealAll(
      definitions,
      now,
    )
    const available = new Map(sealed.map((entry) => [entry.definitionHash, entry]))
    const referenced = new Set<string>()
    for (const proposal of proposals)
      for (const pointer of [proposal.licensed, proposal.manual]) {
        if (!pointer) continue
        const definition = available.get(pointer.hash)?.definition
        if (
          !definition ||
          definition.status !== pointer.status ||
          definition.intervals.length !== pointer.intervalCount
        )
          throw new EntitlementAccessConflictError()
        referenced.add(pointer.hash)
      }
    if (referenced.size !== available.size) throw new EntitlementAccessConflictError()
    for (const result of prepared) {
      if (result.outcome === 'unchanged') continue
      const snapshot = result.snapshot,
        columns = proofColumns(snapshot)
      await this.tx.insert(snapshots).values({ ...columns, snapshot, recordedAt: now })
      if (previous.has(columns.entitlementId)) {
        await this.tx
          .update(heads)
          .set({ ...columns, updatedAt: now })
          .where(eq(heads.entitlementId, columns.entitlementId))
      } else {
        await this.tx.insert(heads).values({ ...columns, createdAt: now, updatedAt: now })
      }
    }
    for (const receipt of receipts) {
      const { state } = receipt,
        columns = {
          entitlementId: state.entitlementId,
          recordVersion: state.version,
          accountId: state.accountId,
          productId: state.productId,
          sourceKind: state.source.kind,
          sourceId: state.source.id,
          entitlementVersion: state.entitlementVersion,
          status: state.status,
          expiresAt: state.expiresAt === null ? null : new Date(state.expiresAt),
          revokedAt: state.revokedAt === null ? null : new Date(state.revokedAt),
          originalSnapshotHash: state.originalSnapshotHash,
          accessRevision: state.access.revision,
          accessSnapshotHash: state.access.snapshotHash,
          stateHash: receipt.stateHash,
          recordedAt: new Date(receipt.recordedAt),
        }
      await this.tx
        .insert(reconciliations)
        .values(columns)
        .onConflictDoUpdate({
          target: reconciliations.entitlementId,
          set: columns,
          setWhere: sql`${reconciliations.stateHash}<>${columns.stateHash}`,
        })
    }
    return prepared
  }

  private ids(raw: readonly string[]) {
    if (raw.length > MAX_ENTITLEMENTS) throw new EntitlementAccessConflictError()
    const ids = raw.map((id) => IdentityUuidSchema.parse(id)).sort()
    if (new Set(ids).size !== ids.length) throw new EntitlementAccessConflictError()
    return ids
  }

  private async lock(ids: readonly string[]) {
    await lockBillingAccount(this.tx, this.accountId)
    await this.tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`members-financial-source:${this.source.kind}:${this.source.id}`},0))`,
    )
    await this.tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`members-purchase-contract:${this.source.kind}:${this.source.id}`},0))`,
    )
    if (!ids.length) return []
    const rows = await this.tx
      .select({
        id: entitlements.id,
        userId: entitlements.userId,
        productId: entitlements.productId,
        sourceKind: entitlements.sourceKind,
        sourceId: entitlements.sourceId,
        version: entitlements.version,
        status: entitlements.status,
        expiresAt: entitlements.expiresAt,
        revokedAt: entitlements.revokedAt,
        originalSnapshotHash: sql<string>`members.entitlement_access_digest(${entitlements.snapshot})`,
      })
      .from(entitlements)
      .where(and(eq(entitlements.userId, this.accountId), inArray(entitlements.id, [...ids])))
      .orderBy(asc(entitlements.id))
      .for('update')
    if (rows.length !== ids.length) throw new EntitlementAccessConflictError()
    return rows
  }

  private async current(ids: readonly string[]) {
    const result = new Map<string, EntitlementAccessSnapshot>()
    if (!ids.length) return result
    const rows = await this.tx
      .select({ head: heads, record: snapshots })
      .from(heads)
      .innerJoin(
        snapshots,
        and(
          eq(snapshots.entitlementId, heads.entitlementId),
          eq(snapshots.revision, heads.revision),
        ),
      )
      .where(inArray(heads.entitlementId, [...ids]))
    for (const { head, record } of rows) {
      const snapshot = assertEntitlementAccessSnapshot(record.snapshot),
        columns = proofColumns(snapshot)
      const { createdAt, updatedAt, ...headProof } = head
      const { snapshot: _body, recordedAt, ...historyProof } = record
      if (
        columns.accountId !== this.accountId ||
        columns.sourceKind !== this.source.kind ||
        columns.sourceId !== this.source.id ||
        canonicalJson(columns) !== canonicalJson(headProof) ||
        canonicalJson(columns) !== canonicalJson(historyProof) ||
        updatedAt.toISOString() !== snapshot.recordedAt ||
        recordedAt.toISOString() !== snapshot.recordedAt ||
        createdAt > updatedAt
      )
        throw new EntitlementAccessConflictError()
      result.set(columns.entitlementId, snapshot)
    }
    return result
  }
}
