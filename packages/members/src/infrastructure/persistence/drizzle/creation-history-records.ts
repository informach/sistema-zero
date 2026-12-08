import { canonicalHistoryIdentityRecords } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, getTableColumns, inArray, sql } from 'drizzle-orm'
import { ContentNotFoundError } from '../../../domain/course/course.errors'
import {
  CreationHistoryConflictError,
  CreationHistoryDecisionRecordSchema,
  CreationHistoryKeySchema,
  CreationHistoryPlanRecordSchema,
  type CreationHistorySummary,
  CreationHistorySummarySchema,
  CreationSourceOperationRecordSchema,
  creationHistoryKeyText,
  creationHistorySummaryHash,
  creationHistoryValueHash,
} from '../../../domain/creations/creation-history'
import type { CreationHistoryContext, CreationHistoryTransaction } from './creation-history-context'
import {
  creationHistoryDecisions as decisions,
  creationHistoryItems as items,
  creationSourceOperations as operations,
  creationHistoryPlans as plans,
} from './schema'

export function creationHistoryRequestHash(
  action: 'capture' | 'classify' | 'freeze',
  actorId: string,
  command: unknown,
) {
  return creationHistoryValueHash('request', { action, actorId, command })
}
export function creationHistoryCohortHash(
  source: unknown,
  summaries: readonly CreationHistorySummary[],
) {
  return creationHistoryValueHash('cohort', {
    source,
    items: summaries.map((row) => ({ key: row.key, summaryHash: creationHistorySummaryHash(row) })),
  })
}
export const creationHistoryKeyHash = (key: unknown) => sha256Hex(creationHistoryKeyText(key))
export function creationHistoryRowKey(row: {
  userId: unknown
  physicalAudience: unknown
  scope: unknown
  tool: unknown
  scopeRef: unknown
}) {
  return CreationHistoryKeySchema.parse({
    userId: row.userId,
    physicalAudience: row.physicalAudience,
    scope: row.scope,
    tool: row.tool,
    scopeRef: row.scopeRef,
  })
}

/** Verificar JSON bruto antes do parse evita mascarar alteração em UUID/trim/valores de auditoria. */
function checked<T>(
  value: unknown,
  hash: string,
  purpose: 'plan_record' | 'decision_record' | 'source_operation_record',
  parse: (input: unknown) => T,
): T {
  try {
    if (creationHistoryValueHash(purpose, value) !== hash) throw new CreationHistoryConflictError()
    return parse(value)
  } catch {
    throw new CreationHistoryConflictError()
  }
}

export async function readCreationHistoryPlanRecord(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  id: string,
) {
  await current.beforeSql(tx)
  const [row] = await tx
    .select({
      ...getTableColumns(plans),
      createdAtUTC6: sql<string>`to_char(${plans.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(plans)
    .where(eq(plans.id, id))
    .limit(1)
  if (!row) throw new ContentNotFoundError('Captura de criações não encontrada.')
  const record = checked(row.record, row.recordHash, 'plan_record', (value) =>
      CreationHistoryPlanRecordSchema.parse(value),
    ),
    view = record.view
  if (
    view.id !== row.id ||
    view.capturedBy !== row.actorId ||
    record.audit.actorSessionId !== row.actorSessionId ||
    view.createdAt !== row.createdAtUTC6 ||
    view.requestHash !== row.requestHash ||
    creationHistoryRequestHash('capture', row.actorId, view.command) !== row.requestHash
  )
    throw new CreationHistoryConflictError()
  await current.beforeSql(tx)
  const captured = await tx
    .select()
    .from(items)
    .where(eq(items.planId, id))
    .orderBy(
      items.userId,
      sql`${items.physicalAudience} collate "C"`,
      sql`${items.tool}::text collate "C"`,
      sql`${items.scope} collate "C"`,
      sql`${items.scopeRef} collate "C"`,
    )
  if (
    captured.length !== view.items.length ||
    creationHistoryCohortHash(view.source, view.items) !== view.sourceHash
  )
    throw new CreationHistoryConflictError()
  for (let index = 0; index < captured.length; index++) {
    const item = captured[index],
      expected = view.items[index]
    if (
      !item ||
      !expected ||
      creationHistoryValueHash('summary', item.summary) !== item.summaryHash
    )
      throw new CreationHistoryConflictError()
    const parsed = CreationHistorySummarySchema.safeParse(item.summary)
    if (!parsed.success) throw new CreationHistoryConflictError()
    const summary = parsed.data,
      key = creationHistoryRowKey(item)
    if (
      creationHistoryKeyText(summary.key) !== creationHistoryKeyText(key) ||
      creationHistoryKeyHash(key) !== item.keyHash ||
      summary.sourceHash !== item.sourceHash ||
      creationHistorySummaryHash(summary) !== creationHistorySummaryHash(expected)
    )
      throw new CreationHistoryConflictError()
  }
  return record
}

export async function readCreationHistoryDecisionRecord(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  id: string,
) {
  await current.beforeSql(tx)
  const [row] = await tx
    .select({
      ...getTableColumns(decisions),
      createdAtUTC6: sql<string>`to_char(${decisions.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(decisions)
    .where(eq(decisions.id, id))
    .limit(1)
  if (!row) return null
  return checkedDecisionRow(row)
}

/** A prévia carrega todos os recibos de heads em uma consulta, mantendo a mesma verificação integral. */
export async function readCreationHistoryDecisionRecords(
  tx: CreationHistoryTransaction,
  current: Pick<CreationHistoryContext, 'beforeSql'>,
  ids: readonly string[],
) {
  if (!ids.length) return []
  if (ids.length > 200 || new Set(ids).size !== ids.length) throw new CreationHistoryConflictError()
  await current.beforeSql(tx)
  const rows = await tx
    .select({
      ...getTableColumns(decisions),
      createdAtUTC6: sql<string>`to_char(${decisions.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(decisions)
    .where(inArray(decisions.id, [...ids]))
  if (rows.length !== ids.length) throw new CreationHistoryConflictError()
  return rows.map(checkedDecisionRow)
}

function checkedDecisionRow(row: typeof decisions.$inferSelect & { createdAtUTC6: string }) {
  const record = checked(row.record, row.recordHash, 'decision_record', (value) =>
      CreationHistoryDecisionRecordSchema.parse(value),
    ),
    view = record.view,
    key = creationHistoryRowKey(row),
    subject = view.subject
  if (
    view.id !== row.id ||
    view.planId !== row.planId ||
    record.audit.actorId !== row.actorId ||
    record.audit.actorSessionId !== row.actorSessionId ||
    view.createdAt !== row.createdAtUTC6 ||
    creationHistoryKeyText(key) !== creationHistoryKeyText(view.key) ||
    view.sourceHash !== row.sourceHash ||
    view.identityHash !== row.identityHash ||
    view.state !== row.state ||
    (subject?.kind ?? null) !== row.targetKind ||
    (subject
      ? subject.kind === 'adult_account'
        ? subject.accountId
        : subject.creatorAccountSnapshotId
      : null) !== row.targetCreatorAccountSnapshotId ||
    creationHistoryRequestHash('classify', row.actorId, record.command) !== row.requestHash
  )
    throw new CreationHistoryConflictError()
  if (sha256Hex(canonicalHistoryIdentityRecords([record.identityFacts])) !== row.identityHash)
    throw new CreationHistoryConflictError()
  return record
}

export async function readCreationSourceOperationRecord(
  tx: CreationHistoryTransaction,
  current: Pick<CreationHistoryContext, 'beforeSql'>,
  id: string,
) {
  await current.beforeSql(tx)
  const [row] = await tx
    .select({
      ...getTableColumns(operations),
      createdAtUTC6: sql<string>`to_char(${operations.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(operations)
    .where(eq(operations.id, id))
    .limit(1)
  if (!row) return null
  return checkedCreationSourceFreezeRow(row)
}

/**
 * O registro V1 do freeze de uma linha já lida (o leitor versionado do lote V7a lê a linha uma vez
 * e só então escolhe a versão). Byte a byte o que o leitor do V1 sempre conferiu.
 */
export function checkedCreationSourceFreezeRow(
  row: typeof operations.$inferSelect & { createdAtUTC6: string },
) {
  const record = checked(row.record, row.recordHash, 'source_operation_record', (value) =>
    CreationSourceOperationRecordSchema.parse(value),
  )
  if (
    row.id !== record.command.id ||
    row.actorId !== record.audit.actorId ||
    row.actorSessionId !== record.audit.actorSessionId ||
    row.mode !== record.after.mode ||
    row.version !== record.after.version ||
    row.createdAtUTC6 !== record.createdAt ||
    creationHistoryRequestHash('freeze', row.actorId, record.command) !== row.requestHash
  )
    throw new CreationHistoryConflictError()
  return record
}
