import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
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
import {
  type CreationSqlStoreSelection,
  canonicalCreationSqlStore,
  LEGACY_CREATION_STORE,
} from './creation-sql-store'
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

/**
 * Virada, lote V5: o armazenamento que um leitor vivo lê para um sujeito, pela fonte global, na
 * mesma fotografia das linhas (a transação de leitura do leitor).
 *
 * - `legacy` e `frozen`: o V1, como hoje (em `frozen` o V1 só lê).
 * - `canonical`: o canônico, para a família (perfil com criador) e o adulto.
 * - O perfil da escola fica como hoje: este leitor lê o V1 para ele (os caminhos canônicos dele são
 *   outros e seguem iguais). Mudar isso é uma decisão (ver o README da escola, lote V5).
 *
 * Sem a linha de controle, ou com ela inválida, fica o V1: o leitor de hoje não dependia dela.
 */
export async function subjectCreationReadSelection(
  tx: Pick<Database, 'select'>,
  identity: LearningStorageIdentity,
  beforeSql: () => Promise<void> = async () => {},
): Promise<CreationSqlStoreSelection> {
  if (identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null)
    return LEGACY_CREATION_STORE
  await beforeSql()
  const [row] = await tx
    .select({
      mode: creationSourceControls.mode,
      version: creationSourceControls.version,
      operationId: creationSourceControls.operationId,
    })
    .from(creationSourceControls)
    .where(eq(creationSourceControls.id, 'creations'))
    .limit(1)
  const state = row ? CreationSourceStateSchema.safeParse(row) : null
  return state?.success && state.data.mode === 'canonical'
    ? canonicalCreationSqlStore(identity)
    : LEGACY_CREATION_STORE
}
