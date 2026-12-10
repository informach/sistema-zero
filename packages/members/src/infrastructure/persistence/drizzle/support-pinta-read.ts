import {
  type LearningStorageIdentity,
  LearningStorageIdentitySchema,
} from '@sistemazero/core/learning-identity'
import { sql } from 'drizzle-orm'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { subjectClosedSql } from './creation-history-import-skips'
import { assertCanonicalCreationSource } from './creation-source-gate'
import { assertCreationStoreOwner, canonicalCreationSqlStore } from './creation-sql-store'
import type { Database } from './db'
import type { PintaCausalActor } from './pinta-causal-scope'
import type { PintaSqlRuntime, PintaSqlTransaction } from './pinta-causal-sql-runtime'
import { withPrivateLearningStorage } from './private-learning-storage'

/** O prazo de uma leitura de suporte, como a janela das leituras do Auth. */
const SUPPORT_READ_MS = 2000

/**
 * Virada, lote V7a: a leitura de suporte do grafo canônico do Pinta, como no V1. A sessão de
 * suporte (`act`) é de impersonação, e o Auth não a aceita como sessão própria do aluno; então,
 * como a porta V1, o Members confia no member-shell (HMAC, consumidor `member-shell`) para o
 * sujeito, lê a identidade canônica pela âncora (`creation_subject_generations`) e só LÊ: uma
 * transação só de leitura, com a fonte em `canonical`. Nunca grava.
 */
export class SupportPintaReadScope {
  private constructor(readonly identity: LearningStorageIdentity) {}
  static capture(identity: LearningStorageIdentity) {
    return new SupportPintaReadScope(LearningStorageIdentitySchema.parse(identity))
  }
}

export function withSupportPintaRead<T>(
  db: Database,
  scope: SupportPintaReadScope,
  actor: PintaCausalActor,
  write: boolean,
  work: (tx: PintaSqlTransaction, runtime: PintaSqlRuntime) => Promise<T>,
): Promise<T> {
  // A leitura de suporte nunca grava (nem a limpeza que uma leitura V1 faria).
  if (write) return Promise.reject(new LearningIdentityUnavailableError())
  const selection = canonicalCreationSqlStore(scope.identity)
  assertCreationStoreOwner(selection, actor)
  return withPrivateLearningStorage(() =>
    db.transaction(
      async (tx) => {
        await tx.execute(sql`select set_config('statement_timeout',${`${SUPPORT_READ_MS}ms`},true)`)
        await assertCanonicalCreationSource(tx, async () => {}, 'snapshot')
        // Revisão do lote V7a: o perfil cercado ou excluído (e o adulto com a área fechada) não é
        // lido, na mesma foto da leitura.
        const identity = scope.identity
        const [row] = await tx.execute<{ closed: boolean }>(
          sql`select ${
            identity.kind === 'adult_account'
              ? subjectClosedSql(
                  sql`'adult_account'`,
                  sql`${identity.accountId}::uuid`,
                  sql`${identity.accountId}::uuid`,
                )
              : subjectClosedSql(
                  sql`'learner_profile'`,
                  sql`${identity.profileId}::uuid`,
                  sql`${identity.creatorAccountSnapshotId}::uuid`,
                )
          } as closed`,
        )
        if (row?.closed !== false)
          throw new AccessDeniedError(
            'As criações deste perfil foram fechadas e não podem ser lidas.',
          )
        return work(tx, { selection, budget: async () => {} })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    ),
  )
}
