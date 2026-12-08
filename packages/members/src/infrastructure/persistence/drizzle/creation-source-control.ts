import { eq, sql } from 'drizzle-orm'
import {
  CreationReopenRequiredError,
  CreationSourceMigratingError,
  LearnerProfileRemovedError,
} from '../../../domain/creations/creation.errors'
import {
  CreationHistoryConflictError,
  CreationHistoryUnavailableError,
  CreationSourceStateSchema,
} from '../../../domain/creations/creation-history'
import type { CreationSourceModeReader } from '../../../domain/ports/creation-source-mode.port'
import type { CreationHistoryContext, CreationHistoryTransaction } from './creation-history-context'
import { readVersionedCreationSourceOperation } from './creation-source-operation-records'
import type { Database } from './db'
import { creationSourceControls } from './schema'
import { sqlFailureMatches } from './transient-sql-failure'

/** Deve corresponder literalmente à custom219; freeze nunca toma quota após esta trava. */
export async function lockCreationSource(
  tx: CreationHistoryTransaction,
  current: CreationHistoryContext,
  mode: 'shared' | 'exclusive',
) {
  if (mode === 'shared') {
    await current.beforeSql(tx)
    await tx.execute(
      sql`select pg_advisory_xact_lock_shared(hashtextextended('creation-source:creations',0))`,
    )
    current.assertCurrent()
    return
  }
  // Não enfileirar exclusivo: um writer antigo pode ter quota antes do trigger, enquanto
  // SQL direto toma a trava do trigger antes da quota. Um exclusivo enfileirado criaria ciclo.
  while (true) {
    await current.beforeSql(tx)
    const result = await tx.execute<{ acquired: boolean }>(
      sql`select pg_try_advisory_xact_lock(hashtextextended('creation-source:creations',0)) as acquired`,
    )
    current.assertCurrent()
    if (result[0]?.acquired === true) return
    await new Promise((resolve) => setTimeout(resolve, 5))
  }
}
export async function readCreationSourceState(
  tx: CreationHistoryTransaction,
  current: Pick<CreationHistoryContext, 'beforeSql'>,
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
    // Virada, lote V7a: o registro da operação pela versão dele (V1 do freeze, V2 da ativação).
    const operation = await readVersionedCreationSourceOperation(tx, current, state.operationId)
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

/**
 * Revisão do C3: só o modo da fonte global, numa leitura curta e somente leitura. Não toma trava:
 * quem escreve confere de novo sob a trava compartilhada (`assertLessonCreationSource`).
 */
export class DrizzleCreationSourceModeReader implements CreationSourceModeReader {
  constructor(private readonly db: Database) {}
  async mode() {
    // Revisão do lote V7a: a linha de controle, o registro e o elo do corte na MESMA foto: uma
    // desativação que comete no meio não vira um conflito falso.
    const state = await this.db.transaction(
      (tx) => readCreationSourceState(tx, { beforeSql: async () => {} }, 'snapshot'),
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
    return state.mode
  }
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

/**
 * Virada, lote V1: o SQLSTATE da cerca do perfil removido na função `legacy_creation_profile_fence`
 * (custom 0291). O 0219 usa PZ003 (fonte fora do `legacy`) e PZ004 (controle ausente).
 */
export const LEARNER_PROFILE_FENCE_SQLSTATE = 'PZ005'

/**
 * Só o modo, numa leitura curta e sem trava (fora da transação desfeita, ou antes de um cron);
 * `null` quando a leitura falha.
 */
export async function readCreationSourceMode(db: Database): Promise<string | null> {
  try {
    const [row] = await db
      .select({ mode: creationSourceControls.mode })
      .from(creationSourceControls)
      .where(eq(creationSourceControls.id, 'creations'))
      .limit(1)
    return row?.mode ?? null
  } catch {
    return null
  }
}

/**
 * Virada, lote V8 (o V1 selado): com a fonte em `canonical`, o gravador do armazenamento antigo
 * recusa ANTES de qualquer trabalho, com o 409 de reabrir que diz a fonte (`canonical_subject`).
 * Antes, só a escrita de verdade batia no gatilho 0219; os caminhos que respondem sem gravar (base
 * vencida, cota medida no V1, partes sem bytes, formato, conta encerrada) saíam do V1 congelado e o
 * cliente resolvia um conflito que não existe. Agora toda escrita V1 em `canonical` dá a mesma
 * resposta, e a porta da V6 passa ao transporte canônico.
 *
 * Só a linha de controle, sem trava: é a dica adiantada (a mesma régua do gatilho, que só lê essa
 * linha). O gatilho 0219 segue a cerca de toda escrita. Em `legacy` e em `frozen` nada muda (a
 * leitura não muda a resposta; na pausa o gatilho segue dando o 503). Sem a linha, nada muda.
 */
export async function refuseLegacyCreationWriteWhenCanonical(
  tx: Pick<Database, 'select'>,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const [row] = await tx
    .select({ mode: creationSourceControls.mode })
    .from(creationSourceControls)
    .where(eq(creationSourceControls.id, 'creations'))
    .limit(1)
  if (row?.mode === 'canonical') throw new CreationReopenRequiredError('canonical_subject')
}

/**
 * Virada, lote V1: a recusa dos gatilhos do V1 vira um erro tipado, sem causa nem SQL. Chamar só
 * DEPOIS do rollback (a transação já rejeitou). O 0219 recusa com PZ003 em `frozen` e em
 * `canonical`; o modo relido separa os dois: `canonical` pede para reabrir (409), o resto é a
 * virada em curso (503 com Retry-After), inclusive quando a releitura falha ou a fonte acabou de
 * voltar ao `legacy` (tentar de novo resolve).
 */
export async function legacyCreationWriteFailure(db: Database, error: unknown): Promise<unknown> {
  if (sqlFailureMatches(error, [LEARNER_PROFILE_FENCE_SQLSTATE]))
    return new LearnerProfileRemovedError()
  if (sqlFailureMatches(error, ['PZ003']))
    return (await readCreationSourceMode(db)) === 'canonical'
      ? // Lote V6: o cliente passa ao transporte canônico e repete o trabalho.
        new CreationReopenRequiredError('canonical_subject')
      : new CreationSourceMigratingError()
  if (sqlFailureMatches(error, ['PZ004', '40001'])) return new CreationHistoryUnavailableError()
  return error
}

/**
 * Virada, lote V1: o ÚNICO embrulho dos gravadores do armazenamento antigo (V1). `run` contém a
 * transação inteira (a do gravador ou a de `withLearningStorageWrite`), então a tradução acontece
 * depois do rollback. Os gatilhos (0219 e 0285/0291) seguem a cerca autoritativa.
 */
export async function withLegacyCreationWrite<T>(db: Database, run: () => Promise<T>): Promise<T> {
  try {
    return await run()
  } catch (error) {
    throw await legacyCreationWriteFailure(db, error)
  }
}

/** O trigger é a cerca autoritativa; traduzir só depois do rollback, sem cause/SQL no erro público. */
export function withLegacyCreationMutation<T>(
  db: Database,
  work: (tx: CreationHistoryTransaction) => Promise<T>,
): Promise<T> {
  return withLegacyCreationWrite(db, () => db.transaction(work))
}

/**
 * Virada, lote V2: os crons de retirada que gravam linhas V1 (o Pinta causal e o Estúdio selado:
 * claim, complete e fail) param quietos fora do `legacy`, como a compactação das lápides. O
 * gatilho 0219 segue a cerca: a recusa (PZ003) desfaz a transação inteira, nada é arrendado nem
 * apagado, e o cron recebe `paused` em vez do erro cru. Os outros erros seguem.
 */
export async function withLegacyCreationRetirement<T>(
  db: Database,
  paused: T,
  run: () => Promise<T>,
): Promise<T> {
  try {
    return await withLegacyCreationWrite(db, run)
  } catch (error) {
    if (
      error instanceof CreationSourceMigratingError ||
      error instanceof CreationReopenRequiredError
    )
      return paused
    throw error
  }
}
