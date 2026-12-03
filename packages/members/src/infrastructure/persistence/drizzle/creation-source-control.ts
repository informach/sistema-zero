import { eq, sql } from 'drizzle-orm'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
  CreationSourceFrozenError,
  CreationSourceStateSchema,
} from '../../../domain/creations/creation-history'
import type { CreationHistoryContext, CreationHistoryTransaction } from './creation-history-context'
import { readCreationSourceOperationRecord } from './creation-history-records'
import type { Database } from './db'
import { creationSourceControls } from './schema'
import { sqlFailureMatches } from './transient-sql-failure'

/** Deve corresponder literalmente à custom219; freeze nunca toma quota após esta trava. */
export async function lockCreationSource(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  mode: 'shared' | 'exclusive',
) {
  await current.beforeSql(tx)
  await tx.execute(
    mode === 'exclusive'
      ? sql`select pg_advisory_xact_lock(hashtextextended('creation-source:creations',0))`
      : sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
  )
  current.assertCurrent()
}
export async function readCreationSourceState(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  access: 'snapshot' | 'share' | 'update',
) {
  await current.beforeSql(tx)
  const query = tx
    .select()
    .from(creationSourceControls)
    .where(eq(creationSourceControls.id, 'creations'))
  const [row] =
    access === 'snapshot'
      ? await query
      : access === 'share'
        ? await query.for('share')
        : await query.for('update')
  if (!row) throw new CreationHistoryUnavailableError()
  const parsed = CreationSourceStateSchema.safeParse({
    mode: row.mode,
    version: row.version,
    operationId: row.operationId,
  })
  if (!parsed.success) throw new CreationHistoryConflictError()
  const state = parsed.data
  if (state.operationId) {
    const operation = await readCreationSourceOperationRecord(tx, current, state.operationId)
    if (
      !operation ||
      operation.after.mode !== state.mode ||
      operation.after.version !== state.version ||
      operation.after.operationId !== state.operationId
    )
      throw new CreationHistoryConflictError()
  }
  return state
}

/** Somente depois de conta/perfil/quota: evitar ciclo com freeze exclusivo enfileirado. */
export async function lockFrozenCreationSource(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  expectedVersion: number,
) {
  await lockCreationSource(tx, current, 'shared')
  const state = await readCreationSourceState(tx, current, 'share')
  if (state.mode !== 'frozen' || state.version !== expectedVersion)
    throw new CreationHistoryConflictError()
  return state
}

/** O trigger é a cerca autoritativa; traduzir só depois do rollback, sem cause/SQL no erro público. */
export async function withLegacyCreationMutation<T>(
  db: Database,
  work: (tx: CreationHistoryTransaction) => Promise<T>,
): Promise<T> {
  try {
    return await db.transaction(work)
  } catch (error) {
    if (sqlFailureMatches(error, ['PZ003'])) throw new CreationSourceFrozenError()
    if (sqlFailureMatches(error, ['PZ004', '40001'])) throw new CreationHistoryUnavailableError()
    throw error
  }
}
