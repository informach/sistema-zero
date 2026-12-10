import { eq, sql } from 'drizzle-orm'
import { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { PintaCausalError } from '../../../domain/creations/pinta-causal-graph'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import {
  refuseLegacyCreationWriteWhenCanonical,
  withLegacyCreationMutation,
} from './creation-source-control'
import { assertCreationStoreOwner, type CreationSqlStoreSelection } from './creation-sql-store'
import { qualifyCreationSubjectGeneration } from './creation-subject-generation'
import type { Database } from './db'
import { assertCanonicalCreationProvenance } from './learning-creation-context'
import {
  type LearningStorageSqlBudget,
  withLearningStorageRead,
  withLearningStorageWrite,
} from './learning-storage-context'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { assertLegacyCreationProfileOrigin } from './legacy-creation-profile-origin'
import {
  assertCanonicalCreationRead,
  assertCanonicalCreationWrite,
} from './lesson-creation-sql-context'
import type { PintaCausalActor } from './pinta-causal-scope'
import { withPrivateLearningStorage } from './private-learning-storage'
import { accountDeletionFences } from './schema'

export type PintaSqlTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export interface PintaSqlRuntime {
  selection: CreationSqlStoreSelection
  budget: LearningStorageSqlBudget
}

/** Algoritmo legado preservado até o corte; não é a autoridade de um perfil canônico. */
export async function lockLegacyPinta(tx: PintaSqlTransaction, a: PintaCausalActor) {
  if (a.accountId === null) throw new LearningIdentityUnavailableError()
  await tx.execute(
    sql`select pg_advisory_xact_lock_shared(hashtextextended(${`members-account:${a.accountId}`},0))`,
  )
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`creation-quota:${a.userId}`},0))`,
  )
  await tx.execute(sql`select set_config('members.pinta_graph_writer','unit-v1',true)`)
  const [fence] = await tx
    .select({ id: accountDeletionFences.accountId })
    .from(accountDeletionFences)
    .where(eq(accountDeletionFences.accountId, a.accountId))
  if (fence) throw new PintaCausalError('account-deleting')
  // Revisão do C3: o perfil de origem da escola nunca grava pelo V1 (recusa tipada, sem 500;
  // desde o lote V8, só fora de `canonical`).
  await assertLegacyCreationProfileOrigin(tx, a.userId, a.audience)
}

/** A aplicação atestou a sessão; o store nunca chama Auth sob lock ou infere kind por audience. */
export async function withPintaSqlStore<T>(
  db: Database,
  clock: () => Date,
  actor: PintaCausalActor,
  selection: CreationSqlStoreSelection,
  context: LearningCreationContext | null,
  write: boolean,
  work: (tx: PintaSqlTransaction, runtime: PintaSqlRuntime) => Promise<T>,
): Promise<T> {
  if (selection.kind === 'legacy') {
    if (context !== null) throw new LearningIdentityUnavailableError()
    return withLegacyCreationMutation(db, async (tx) => {
      // Virada, lote V8: com a fonte em `canonical`, a escrita no grafo V1 recusa antes de tudo
      // (409 de reabrir com `canonical_subject`; o BFF diz `source-canonical` e a fila causal passa
      // ao endereço canônico). A leitura do grafo V1 segue: as tabelas V1 ficam só de leitura.
      if (write) await refuseLegacyCreationWriteWhenCanonical(tx)
      await lockLegacyPinta(tx, actor)
      // Compatibilidade somente do store legado: não havia janela Auth neste contrato antigo.
      return work(tx, { selection, budget: async () => {} })
    })
  }
  if (!(context instanceof LearningCreationContext)) throw new LearningIdentityUnavailableError()
  context.assertCurrent()
  assertCreationStoreOwner(selection, actor)
  const originalDeadline = Date.parse(context.validUntil)
  const run = async (tx: PintaSqlTransaction, originalBudget: LearningStorageSqlBudget) => {
    const budget = async () => {
      context.assertCurrent()
      await originalBudget()
      context.assertCurrent()
      const deadline = Date.parse(context.validUntil)
      // Uma intenção pode vencer antes da prova Auth. O prazo só diminui após ler a intenção sob trava.
      if (deadline < originalDeadline) {
        const remaining = Math.max(1, Math.floor(deadline - context.assertCurrent()))
        await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true),
          set_config('lock_timeout',${`${remaining}ms`},true)`)
        context.assertCurrent()
      }
    }
    await qualifyCreationSubjectGeneration(tx, context, write, budget)
    // Virada, lotes V1 e V5 (Bloqueio A): o grafo canônico da família e do adulto só grava e só lê
    // com a fonte global em `canonical`; o perfil institucional segue a regra de sempre (volta sem
    // ler).
    if (write) await assertCanonicalCreationWrite(tx, budget, context)
    else await assertCanonicalCreationRead(tx, budget, context)
    await budget()
    await assertCanonicalCreationProvenance(tx, selection.identity)
    if (write) {
      await budget()
      await tx.execute(sql`select set_config('members.pinta_graph_writer','unit-v1',true)`)
    }
    const result = await work(tx, { selection, budget })
    context.assertCurrent()
    return result
  }
  return withPrivateLearningStorage(() =>
    write
      ? withLearningStorageWrite(db, context.storage, clock, async (tx, identity, _at, budget) => {
          assertCreationStoreOwner(selection, {
            ...learningSubjectCoordinates(identity),
            audience: learningAudience(identity.kind),
          })
          return run(tx, budget)
        })
      : withLearningStorageRead(db, context.storage, clock, async (tx, identity, budget) => {
          assertCreationStoreOwner(selection, {
            ...learningSubjectCoordinates(identity),
            audience: learningAudience(identity.kind),
          })
          return run(tx, budget)
        }),
  )
}
