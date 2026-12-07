import { eq, sql } from 'drizzle-orm'
import { canonicalCreationSourceRefusal } from '../../../domain/creations/canonical-creation-source'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
  CreationSourceStateSchema,
} from '../../../domain/creations/creation-history'
import type {
  CreationSourceMode,
  CreationSourceModeReader,
} from '../../../domain/ports/creation-source-mode.port'
import type { CreationHistoryTransaction } from './creation-history-context'
import type { Database } from './db'
import { creationSourceControls } from './schema'

/**
 * Virada, lote V5: a regra dos transportes canônicos da família e do adulto
 * (`canonicalCreationSourceRefusal`) sob a mesma trava compartilhada e a mesma leitura do gatilho 0219 dos gravadores V1
 * (`creation-source:creations` e a linha de controle `FOR SHARE`). Numa transação só de leitura
 * (`snapshot`) o `FOR SHARE` não existe: a trava compartilhada vale e o modo vem da fotografia.
 *
 * Confere a linha de controle (estado e a chave estrangeira da operação, que o banco garante), sem
 * ler o registro da operação: o leitor do registro da ativação (V2) chega com a V7.
 */
export async function assertCanonicalCreationSource(
  tx: CreationHistoryTransaction,
  beforeSql: () => Promise<void>,
  access: 'snapshot' | 'share',
) {
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
  )
  await beforeSql()
  const query = tx
    .select({
      mode: creationSourceControls.mode,
      version: creationSourceControls.version,
      operationId: creationSourceControls.operationId,
    })
    .from(creationSourceControls)
    .where(eq(creationSourceControls.id, 'creations'))
  const [row] = access === 'share' ? await query.for('share') : await query
  if (!row) throw new CreationHistoryUnavailableError()
  const state = CreationSourceStateSchema.safeParse(row)
  if (!state.success) throw new CreationHistoryConflictError()
  const refusal = canonicalCreationSourceRefusal(state.data.mode)
  if (refusal) throw refusal
}

/**
 * Virada, lote V5: só o modo, numa leitura curta e sem trava, para a recusa adiantada dos
 * transportes canônicos e para `lessonDraftSource`. Quem grava confere de novo sob a trava
 * (`assertCanonicalCreationSource`). Não lê o registro da operação (ver acima).
 */
export class DrizzleCreationSourceGateReader implements CreationSourceModeReader {
  constructor(private readonly db: Database) {}
  async mode(): Promise<CreationSourceMode> {
    const [row] = await this.db
      .select({
        mode: creationSourceControls.mode,
        version: creationSourceControls.version,
        operationId: creationSourceControls.operationId,
      })
      .from(creationSourceControls)
      .where(eq(creationSourceControls.id, 'creations'))
      .limit(1)
    if (!row) throw new CreationHistoryUnavailableError()
    const state = CreationSourceStateSchema.safeParse(row)
    if (!state.success) throw new CreationHistoryConflictError()
    return state.data.mode
  }
}
