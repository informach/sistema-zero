import {
  type CreationCutItemSnapshot,
  CreationCutItemSnapshotSchema,
  type CreationCutView,
  CreationCutViewSchema,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import { and, eq, getTableColumns, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  CreationCutConflictError,
  type CreationCutOperationRecord,
  CreationCutOperationRecordSchema,
  creationCutOperationRecordHash,
} from '../../../domain/creations/creation-source-cut'
import type { CreationHistoryContext, CreationHistoryTransaction } from './creation-history-context'
import {
  creationSourceCuts as cuts,
  creationSourceCutItems as items,
  creationSourceCutOperations as operations,
} from './creation-source-cut.schema'

/** mode:string preserves microseconds, but PG's display format is not the canonical Auth UTC6. */
export const creationCutItemColumns = () => ({
  ...getTableColumns(items),
  targetAuthCreatedAt: sql<
    string | null
  >`to_char(${items.targetAuthCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
})

export function checkedCreationCutItem(row: typeof items.$inferSelect): {
  snapshot: CreationCutItemSnapshot
  hash: string
  planId: string
} {
  try {
    if (creationCutValueHash('item', row.snapshot) !== row.itemHash)
      throw new CreationCutConflictError()
    const snapshot = CreationCutItemSnapshotSchema.parse(row.snapshot),
      c = snapshot.classification
    if (
      snapshot.keyHash !== row.keyHash ||
      snapshot.revision !== row.itemRevision ||
      snapshot.previousItemHash !== row.previousItemHash ||
      snapshot.sourceHash !== row.sourceHash ||
      snapshot.summaryHash !== row.summaryHash ||
      snapshot.key.userId !== row.userId ||
      snapshot.key.physicalAudience !== row.physicalAudience ||
      snapshot.key.scope !== row.scope ||
      snapshot.key.tool !== row.tool ||
      snapshot.key.scopeRef !== row.scopeRef ||
      c.state !== row.classification ||
      c.decisionId !== row.decisionId ||
      (c.state === 'needs_resolution' ? c.reason : null) !== row.resolutionReason ||
      (c.state === 'anchored' ? c.decisionHash : null) !== row.decisionHash ||
      (c.state === 'anchored' ? c.identityHash : null) !== row.identityHash ||
      (c.state === 'anchored' ? c.bindingHash : null) !== row.bindingHash ||
      (c.state === 'anchored' ? c.target.identity.kind : null) !== row.targetKind ||
      (c.state === 'anchored'
        ? c.target.identity.kind === 'adult_account'
          ? c.target.identity.accountId
          : c.target.identity.profileId
        : null) !== row.targetId ||
      (c.state === 'anchored'
        ? c.target.identity.kind === 'adult_account'
          ? c.target.identity.accountId
          : c.target.identity.creatorAccountSnapshotId
        : null) !== row.targetCreatorAccountSnapshotId ||
      (c.state === 'anchored' ? c.target.generationCreatedAt : null) !== row.targetAuthCreatedAt ||
      (c.state === 'anchored' ? c.target.generationHash : null) !== row.targetGenerationHash
    )
      throw new CreationCutConflictError()
    return { snapshot, hash: row.itemHash, planId: row.planId }
  } catch (error) {
    if (error instanceof z.ZodError) throw new CreationCutConflictError()
    throw error
  }
}

export async function readCreationCutOperation(
  tx: CreationHistoryTransaction,
  current: Pick<CreationHistoryContext, 'beforeSql'>,
  id: string,
): Promise<CreationCutOperationRecord | null> {
  await current.beforeSql(tx)
  const [row] = await tx
    .select({
      ...getTableColumns(operations),
      targetAuthCreatedAt: sql<
        string | null
      >`to_char(${operations.targetAuthCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      createdAt: sql<string>`to_char(${operations.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(operations)
    .where(eq(operations.id, id))
    .limit(1)
  if (!row) return null
  try {
    if (creationCutOperationRecordHash(row.record) !== row.recordHash)
      throw new CreationCutConflictError()
    const record = CreationCutOperationRecordSchema.parse(row.record)
    if (
      record.command.id !== row.id ||
      record.command.action !== row.kind ||
      record.actorId !== row.actorId ||
      record.requestHash !== row.requestHash ||
      record.result.view.id !== row.cutId ||
      record.result.view.revision !== row.resultRevision ||
      creationCutValueHash('view', record.result.view) !== row.resultViewHash ||
      record.createdAt !== row.createdAt
    )
      throw new CreationCutConflictError()
    if (record.command.action === 'import_admission') {
      const c = record.command,
        identity = c.target.identity
      if (
        c.keyHash !== row.keyHash ||
        c.itemHash !== row.itemHash ||
        c.sourceHash !== row.sourceHash ||
        identity.kind !== row.targetKind ||
        (identity.kind === 'adult_account' ? identity.accountId : identity.profileId) !==
          row.targetId ||
        (identity.kind === 'adult_account'
          ? identity.accountId
          : identity.creatorAccountSnapshotId) !== row.targetCreatorAccountSnapshotId ||
        c.target.generationCreatedAt !== row.targetAuthCreatedAt ||
        c.target.generationHash !== row.targetGenerationHash ||
        c.domainOrigin.key.domain !== row.targetDomain ||
        c.domainOrigin.receiptRef !== row.targetDomainReceiptRef ||
        c.domainOrigin.originHash !== row.targetDomainOriginHash
      )
        throw new CreationCutConflictError()
    } else if (
      row.keyHash !== null ||
      row.itemHash !== null ||
      row.sourceHash !== null ||
      row.tool !== null ||
      row.scopeRef !== null ||
      row.targetKind !== null ||
      row.targetId !== null ||
      row.targetCreatorAccountSnapshotId !== null ||
      row.targetAuthCreatedAt !== null ||
      row.targetGenerationHash !== null ||
      row.targetDomain !== null ||
      row.targetDomainReceiptRef !== null ||
      row.targetDomainOriginHash !== null
    )
      throw new CreationCutConflictError()
    if (record.command.action === 'import_commit') {
      if (
        row.admissionKind !== 'import_admission' ||
        row.admissionId !== record.command.admissionId ||
        row.admissionHash !== record.command.admissionHash
      )
        throw new CreationCutConflictError()
    } else if (row.admissionId !== null || row.admissionKind !== null || row.admissionHash !== null)
      throw new CreationCutConflictError()
    if (record.result.items.length) {
      await current.beforeSql(tx)
      const persisted = await tx
        .select(creationCutItemColumns())
        .from(items)
        .where(
          and(
            eq(items.cutId, row.cutId),
            inArray(
              items.itemHash,
              record.result.items.map((item) => creationCutValueHash('item', item)),
            ),
          ),
        )
      if (persisted.length !== record.result.items.length) throw new CreationCutConflictError()
      const hashes = new Set(persisted.map((item) => checkedCreationCutItem(item).hash))
      if (record.result.items.some((item) => !hashes.has(creationCutValueHash('item', item))))
        throw new CreationCutConflictError()
    }
    return record
  } catch (error) {
    if (error instanceof z.ZodError) throw new CreationCutConflictError()
    throw error
  }
}

export async function readCreationCut(
  tx: CreationHistoryTransaction,
  current: Pick<CreationHistoryContext, 'beforeSql'>,
  id: string,
  lock = false,
): Promise<CreationCutView> {
  await current.beforeSql(tx)
  const query = tx
    .select({
      ...getTableColumns(cuts),
      createdAt: sql<string>`to_char(${cuts.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
      updatedAt: sql<string>`to_char(${cuts.updatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(cuts)
    .where(eq(cuts.id, id))
  const [row] = lock ? await query.for('update') : await query
  if (!row) throw new CreationCutConflictError()
  try {
    if (creationCutValueHash('view', row.view) !== row.viewHash)
      throw new CreationCutConflictError()
    const view = CreationCutViewSchema.parse(row.view)
    if (
      view.id !== row.id ||
      view.revision !== row.revision ||
      view.state !== row.state ||
      view.chainHash !== row.chainHash ||
      view.manifestHash !== row.manifestHash ||
      view.freeze.operationId !== row.freezeOperationId ||
      view.freeze.version !== row.freezeVersion ||
      row.freezeMode !== 'frozen' ||
      view.createdAt !== row.createdAt ||
      view.updatedAt !== row.updatedAt
    )
      throw new CreationCutConflictError()
    await current.beforeSql(tx)
    const [operation] = await tx
      .select({ id: operations.id })
      .from(operations)
      .where(and(eq(operations.cutId, id), eq(operations.resultRevision, view.revision)))
    const receipt = operation ? await readCreationCutOperation(tx, current, operation.id) : null
    assertAcceptedCreationCutView(view, row.viewHash, receipt)
    const genesis = view.revision === 0 ? receipt : await readCreationCutOperation(tx, current, id)
    if (
      genesis?.command.action !== 'begin' ||
      genesis.actorId !== row.createdBy ||
      genesis.createdAt !== view.createdAt ||
      genesis.command.freeze.operationId !== view.freeze.operationId ||
      genesis.command.freeze.version !== view.freeze.version
    )
      throw new CreationCutConflictError()
    if (receipt.beforeView) {
      await current.beforeSql(tx)
      const [prior] = await tx
        .select({ id: operations.id })
        .from(operations)
        .where(
          and(eq(operations.cutId, id), eq(operations.resultRevision, receipt.beforeView.revision)),
        )
      const previous = prior ? await readCreationCutOperation(tx, current, prior.id) : null
      if (
        !previous ||
        creationCutValueHash('view', previous.result.view) !==
          creationCutValueHash('view', receipt.beforeView)
      )
        throw new CreationCutConflictError()
    }
    return view
  } catch (error) {
    if (error instanceof z.ZodError) throw new CreationCutConflictError()
    throw error
  }
}

/** The caller loads/checks the immutable operation row; a rehashed header alone is insufficient. */
export function assertAcceptedCreationCutView(
  view: CreationCutView,
  viewHash: string,
  accepted: CreationCutOperationRecord | null,
): asserts accepted is CreationCutOperationRecord {
  if (
    !accepted ||
    accepted.result.view.id !== view.id ||
    accepted.result.view.revision !== view.revision ||
    creationCutValueHash('view', view) !== viewHash ||
    creationCutValueHash('view', accepted.result.view) !== viewHash
  )
    throw new CreationCutConflictError()
}
