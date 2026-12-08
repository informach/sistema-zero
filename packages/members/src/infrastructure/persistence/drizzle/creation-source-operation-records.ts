import {
  creationCutRequestHash,
  creationCutValueHash,
} from '@sistemazero/core/creations/creation-source-cut'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { eq, getTableColumns, sql } from 'drizzle-orm'
import { z } from 'zod'
import {
  CreationHistoryConflictError,
  type CreationSourceOperationRecord,
  creationHistoryValueHash,
} from '../../../domain/creations/creation-history'
import {
  type CreationSourceActivate,
  type CreationSourceActivationRecord,
  CreationSourceActivationRecordSchema,
} from '../../../domain/creations/creation-source-cut'
import { creationSourceOperations } from './creation-history.schema'
import type { CreationHistoryContext, CreationHistoryTransaction } from './creation-history-context'
import { checkedCreationSourceFreezeRow } from './creation-history-records'
import {
  creationSourceCutOperations as cutOperations,
  creationSourceCuts as cuts,
} from './creation-source-cut.schema'

/** O hash do pedido da ativação (V2): um espaço de nomes próprio, nunca um recibo V1 de freeze. */
export function creationSourceActivationRequestHash(
  actorId: string,
  command: CreationSourceActivate,
) {
  return creationCutValueHash('source_activation_request', { actorId, command })
}

/**
 * Virada, lote V7a: o leitor versionado do registro da operação da fonte. Lê a linha UMA vez:
 *
 * - `frozen/1`: o registro V1 do freeze, byte a byte o que o leitor do V1 sempre conferiu;
 * - `canonical/2`: o registro V2 da ativação (o hash, o esquema e a correlação com a linha) e, num
 *   comando só, o corte dele `activated` com a mesma visão e o recibo `activate` do corte com o
 *   mesmo pedido e a mesma visão. Corre em toda leitura canônica (a régua dos transportes e o
 *   estado da fonte), então não relê a cadeia inteira do corte: o corte e os recibos só crescem
 *   pelos gatilhos da 0233, 0306 e 0308;
 * - qualquer outro modo ou versão: conflito.
 */
export async function readVersionedCreationSourceOperation(
  tx: CreationHistoryTransaction,
  current: Pick<CreationHistoryContext, 'beforeSql'>,
  id: string,
): Promise<CreationSourceOperationRecord | CreationSourceActivationRecord | null> {
  id = IdentityUuidSchema.parse(id)
  // A linha de base nativa da ativação (lote V7a) não é lida aqui: este leitor corre em toda leitura
  // canônica; só a desativação a lê, conferida pelo hash do registro.
  const { nativeBaseline: _baseline, ...columns } = getTableColumns(creationSourceOperations)
  await current.beforeSql(tx)
  const [row] = await tx
    .select({
      ...columns,
      createdAtUTC6: sql<string>`to_char(${creationSourceOperations.createdAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(creationSourceOperations)
    .where(eq(creationSourceOperations.id, id))
    .limit(1)
  if (!row) return null
  if (row.mode === 'frozen' && row.version === 1)
    return checkedCreationSourceFreezeRow({ ...row, nativeBaseline: null })
  if (row.mode !== 'canonical' || row.version !== 2) throw new CreationHistoryConflictError()
  let record: CreationSourceActivationRecord
  try {
    if (creationHistoryValueHash('source_operation_record', row.record) !== row.recordHash)
      throw new CreationHistoryConflictError()
    record = CreationSourceActivationRecordSchema.parse(row.record)
  } catch (error) {
    if (error instanceof z.ZodError) throw new CreationHistoryConflictError()
    throw error
  }
  if (
    record.command.id !== row.id ||
    record.after.operationId !== row.id ||
    record.audit.actorId !== row.actorId ||
    record.audit.actorSessionId !== row.actorSessionId ||
    record.createdAt !== row.createdAtUTC6 ||
    creationSourceActivationRequestHash(row.actorId, record.command) !== row.requestHash
  )
    throw new CreationHistoryConflictError()
  const viewHash = creationCutValueHash('view', record.manifest)
  await current.beforeSql(tx)
  const [link] = await tx.execute<{ ok: boolean }>(sql`select exists(select 1 from ${cuts} k
      join ${cutOperations} o on o.cut_id=k.id and o.result_revision=k.revision
      where k.id=${record.command.cutId}::uuid and k.state='activated' and k.view_hash=${viewHash}
        and k.freeze_operation_id=${record.before.operationId}::uuid
        and o.id=${row.id}::uuid and o.kind='activate' and o.actor_id=${row.actorId}::uuid
        and o.request_hash=${creationCutRequestHash(row.actorId, record.command)}
        and o.result_view_hash=${viewHash}) as ok`)
  if (link?.ok !== true) throw new CreationHistoryConflictError()
  return record
}
