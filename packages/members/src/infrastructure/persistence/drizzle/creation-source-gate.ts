import type { LearningStorageIdentity } from '@sistemazero/core/learning-identity'
import { eq, sql } from 'drizzle-orm'
import { canonicalCreationSourceRefusal } from '../../../domain/creations/canonical-creation-source'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
  type CreationSourceState,
  CreationSourceStateSchema,
} from '../../../domain/creations/creation-history'
import type {
  CreationSourceMode,
  CreationSourceModeReader,
} from '../../../domain/ports/creation-source-mode.port'
import type { CreationHistoryTransaction } from './creation-history-context'
import { readVersionedCreationSourceOperation } from './creation-source-operation-records'
import {
  type CreationSqlStoreSelection,
  canonicalCreationSqlStore,
  LEGACY_CREATION_STORE,
} from './creation-sql-store'
import type { Database } from './db'
import { creationSourceControls } from './schema'

/**
 * Virada, lote V5: a regra dos transportes canônicos da família e do adulto
 * (`canonicalCreationSourceRefusal`).
 *
 * - Escrita (`share`): a mesma trava compartilhada e a mesma leitura do gatilho 0219 dos gravadores
 *   V1 (`creation-source:creations` e a linha de controle `FOR SHARE`); o freeze, a volta e a
 *   desativação esperam esta transação.
 * - Leitura (`snapshot`, transação só de leitura): só a linha de controle da fotografia, sem a
 *   trava. A fotografia REPEATABLE READ já nasceu antes de qualquer trava, então a trava não daria
 *   segurança, e leituras contínuas em `canonical` atrasariam o laço do freeze e da desativação.
 *
 * Confere a linha de controle (estado e a chave estrangeira da operação, que o banco garante). Em
 * `legacy` e `frozen` a recusa vem antes de ler o registro. Em `canonical` (lote V7a), o registro
 * da ativação pelo leitor versionado (`readVersionedCreationSourceOperation`): o V2 íntegro, com o
 * corte ativado, e o estado prometido igual ao da linha de controle.
 *
 * Revisão do lote V7a: em `snapshot` numa transação READ COMMITTED, cada comando vê uma foto nova;
 * uma desativação que comete entre a linha de controle e o registro faz o elo do corte faltar. Então,
 * só nesse caso, a linha de controle é relida uma vez: se mudou, vale o estado novo (a pausa recusa
 * como pausa, não como conflito). Em REPEATABLE READ a releitura vê a mesma foto e o conflito fica.
 */
export async function assertCanonicalCreationSource(
  tx: CreationHistoryTransaction,
  beforeSql: () => Promise<void>,
  access: 'snapshot' | 'share',
) {
  if (access === 'share') {
    await beforeSql()
    await tx.execute(
      sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
    )
  }
  const state = await readCreationSourceControl(tx, beforeSql, access)
  try {
    await assertCreationSourceActivation(tx, beforeSql, state)
  } catch (error) {
    if (access !== 'snapshot' || !(error instanceof CreationHistoryConflictError)) throw error
    const again = await readCreationSourceControl(tx, beforeSql, 'snapshot')
    if (
      again.mode === state.mode &&
      again.version === state.version &&
      again.operationId === state.operationId
    )
      throw error
    await assertCreationSourceActivation(tx, beforeSql, again)
  }
}

async function readCreationSourceControl(
  tx: CreationHistoryTransaction,
  beforeSql: () => Promise<void>,
  access: 'snapshot' | 'share',
) {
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
  return state.data
}

/**
 * A conferência do registro da ativação (lote V7a), a mesma da régua dos transportes. Fora de
 * `canonical`, recusa pela semântica do V1 (`canonicalCreationSourceRefusal`) antes de ler o
 * registro. Em `canonical`, o registro V2 íntegro pelo leitor versionado
 * (`readVersionedCreationSourceOperation`, com o vínculo ao corte ativado) e o estado prometido
 * (`after.mode`, `version` e `operationId`) igual ao da linha de controle; senão,
 * `CreationHistoryConflictError`. Exportada para o Pensa (lote V6b), que lê o modo pela própria
 * régua e confere o registro só em `canonical`.
 */
export async function assertCreationSourceActivation(
  tx: CreationHistoryTransaction,
  beforeSql: () => Promise<void>,
  state: CreationSourceState,
) {
  const refusal = canonicalCreationSourceRefusal(state.mode)
  if (refusal) throw refusal
  const operationId = state.operationId
  if (!operationId) throw new CreationHistoryConflictError()
  const operation = await readVersionedCreationSourceOperation(
    tx,
    { beforeSql: async () => beforeSql() },
    operationId,
  )
  if (
    !operation ||
    operation.after.mode !== state.mode ||
    operation.after.version !== state.version ||
    operation.after.operationId !== operationId
  )
    throw new CreationHistoryConflictError()
}

/**
 * Virada, lote V5: só o modo, numa leitura curta e sem trava, para a recusa adiantada dos
 * transportes canônicos e para `lessonDraftSource`. Quem grava confere de novo sob a trava
 * (`assertCanonicalCreationSource`, que lê o registro da ativação desde o lote V7a). Esta leitura
 * é só a dica adiantada: não lê o registro.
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
 * - O perfil da escola (sem criador): o V1, como antes (vazio para ele), salvo quando o leitor pede
 *   `schoolProfile: 'canonical'`. Lote V6 (decisão): o "envio em dia" (os fatos da seção) e a
 *   verificação de projeto pedem o canônico, em qualquer modo, porque os rascunhos dele são
 *   canônicos (o C1 e o C3b). A galeria e a entrega do desenho pela rota de sempre e a guarda do
 *   envio antigo do Pinta seguem a régua antiga: o perfil da escola entrega só pela rota própria
 *   dele, com a admissão.
 * - Lote V8: a régua antiga do perfil da escola (sem a opção, ou `schoolProfile: 'legacy'`) é a de
 *   todo perfil: o V1 em `legacy` e `frozen` (como antes), o canônico em `canonical`. Depois da
 *   virada esse perfil guarda as ferramentas livres no canônico, e a galeria de sempre abre para
 *   ele em casa. Em `legacy` o perfil da escola passa a ler a linha de controle (sem efeito na
 *   resposta).
 *
 * Sem a linha de controle, ou com ela inválida, fica o V1: o leitor de hoje não dependia dela.
 */
export async function subjectCreationReadSelection(
  tx: Pick<Database, 'select'>,
  identity: LearningStorageIdentity,
  beforeSql: () => Promise<void> = async () => {},
  options: { schoolProfile?: 'canonical' | 'legacy' } = {},
): Promise<CreationSqlStoreSelection> {
  if (
    identity.kind === 'learner_profile' &&
    identity.creatorAccountSnapshotId === null &&
    options.schoolProfile === 'canonical'
  )
    return canonicalCreationSqlStore(identity)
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
