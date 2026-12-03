import { creationCutValueHash } from '@sistemazero/core/creations/creation-source-cut'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  CreationHistoryConflictError,
  type CreationSourceOperationRecord,
  creationHistoryValueHash,
} from '../../../domain/creations/creation-history'
import {
  type CreationSourceActivationRecord,
  CreationSourceActivationRecordSchema,
} from '../../../domain/creations/creation-source-cut'
import { creationSourceOperations } from './creation-history.schema'
import type { CreationHistoryContext, CreationHistoryTransaction } from './creation-history-context'
import { readCreationSourceOperationRecord } from './creation-history-records'
import { readCreationCut, readCreationCutOperation } from './creation-source-cut-records'

/**
 * Versioned immutable record reader, not an activation authority or an alternate source gate.
 * V1 delegates to the existing reader byte for byte. The old state CHECK remains frozen-only.
 * The future activation transaction must additionally prove bytes/drain/retirement before writing V2.
 */
export async function readVersionedCreationSourceOperation(
  tx: CreationHistoryTransaction,
  current: Pick<CreationHistoryContext, 'beforeSql'>,
  id: string,
): Promise<CreationSourceOperationRecord | CreationSourceActivationRecord | null> {
  id = IdentityUuidSchema.parse(id)
  await current.beforeSql(tx)
  const [row] = await tx.execute<{
    id: string
    mode: string
    version: number
    actorId: string
    actorSessionId: string
    requestHash: string
    recordHash: string
    record: unknown
    createdAt: string
  }>(sql`select id,mode::text,version,actor_id as "actorId",actor_session_id as "actorSessionId",
      request_hash as "requestHash",record_hash as "recordHash",record,
      to_char(created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as "createdAt"
    from ${creationSourceOperations} where id=${id}::uuid`)
  if (!row) return null
  if (row.mode === 'frozen' && row.version === 1)
    return readCreationSourceOperationRecord(tx, current, id)
  if (row.mode !== 'canonical' || row.version !== 2) throw new CreationHistoryConflictError()
  try {
    if (creationHistoryValueHash('source_operation_record', row.record) !== row.recordHash)
      throw new CreationHistoryConflictError()
    const record = CreationSourceActivationRecordSchema.parse(row.record)
    // New request namespace is intentional; it cannot masquerade as a V1 freeze receipt.
    if (
      record.command.id !== row.id ||
      record.audit.actorId !== row.actorId ||
      record.audit.actorSessionId !== row.actorSessionId ||
      record.createdAt !== row.createdAt ||
      creationCutValueHash('source_activation_request', {
        actorId: row.actorId,
        command: record.command,
      }) !== row.requestHash
    )
      throw new CreationHistoryConflictError()
    const manifest = await readCreationCut(tx, current, record.command.cutId),
      operation = await readCreationCutOperation(tx, current, id)
    if (
      operation?.command.action !== 'activate' ||
      creationCutValueHash('activation_command', operation.command) !==
        creationCutValueHash('activation_command', record.command) ||
      creationCutValueHash('view', manifest) !== creationCutValueHash('view', record.manifest) ||
      creationCutValueHash('view', operation.result.view) !== creationCutValueHash('view', manifest)
    )
      throw new CreationHistoryConflictError()
    return record
  } catch (error) {
    if (error instanceof z.ZodError) throw new CreationHistoryConflictError()
    throw error
  }
}
