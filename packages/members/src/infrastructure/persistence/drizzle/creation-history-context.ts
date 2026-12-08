import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sql } from 'drizzle-orm'
import { captureHistoryIdentitySource } from '../../../domain/conversations/history-identity-source'
import {
  CreationHistoryAuditSchema,
  CreationHistoryUnavailableError,
} from '../../../domain/creations/creation-history'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { LearningStorageUnavailableError } from '../../../domain/learning/learning-storage.errors'
import type { CreationHistoryAuthorityInput } from '../../../domain/ports/creation-history-repository.port'
import { assertAdultNamespaceOpen } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { withPrivateLearningStorage } from './private-learning-storage'
import { sqlFailureMatches } from './transient-sql-failure'

export type CreationHistoryTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export type CreationHistoryContext = ReturnType<typeof capture> & {
  beforeSql: (tx: CreationHistoryTransaction) => Promise<void>
}

/** Fonte factual histórica real, operador administrativo próprio e janela original antes da rede. */
function capture(input: CreationHistoryAuthorityInput, clock: () => Date) {
  const started = input.startedAt
  if (!Number.isFinite(started)) throw new CreationHistoryUnavailableError()
  let highWater = started
  const monotonic = () => {
    const value = clock(),
      now = value.getTime()
    if (!Number.isFinite(now) || now < highWater) throw new CreationHistoryUnavailableError()
    highWater = now
    return value
  }
  try {
    const current = captureHistoryIdentitySource(
        input.inspection,
        input.expectedRequest,
        monotonic,
      ),
      operator = current.inspection.operator,
      deadline = Math.min(started + 2000, Date.parse(operator.validUntil)),
      audit = CreationHistoryAuditSchema.parse({
        actorId: operator.request.actor.userId,
        actorSessionId: operator.request.actor.sessionId,
        userVersion: operator.userVersion,
        role: operator.role,
        checkedAt: operator.checkedAt,
        validUntil: operator.validUntil,
      })
    const assertCurrent = () => {
      try {
        current.assertCurrent()
        const now = monotonic().getTime()
        if (now >= deadline) throw new CreationHistoryUnavailableError()
        return now
      } catch {
        throw new CreationHistoryUnavailableError()
      }
    }
    assertCurrent()
    return { inspection: current.inspection, audit, deadline, assertCurrent }
  } catch {
    throw new CreationHistoryUnavailableError()
  }
}

export async function withCreationHistoryAuthority<T>(
  db: Database,
  input: CreationHistoryAuthorityInput,
  clock: () => Date,
  write: boolean,
  work: (tx: CreationHistoryTransaction, current: CreationHistoryContext, at: Date) => Promise<T>,
  additionalAccounts: readonly string[] = [],
): Promise<T> {
  const current = capture(input, clock)
  const beforeSql = async (tx: CreationHistoryTransaction) => {
    const remaining = Math.max(1, current.deadline - current.assertCurrent())
    await tx.execute(sql`select set_config('statement_timeout',${`${remaining}ms`},true)`)
    current.assertCurrent()
  }
  try {
    return await withPrivateLearningStorage(() =>
      db.transaction(
        async (tx) => {
          await beforeSql(tx)
          await tx.execute(sql`set local time zone 'UTC'`)
          if (write)
            for (const id of [
              ...new Set([
                current.audit.actorId,
                ...additionalAccounts.map((value) => IdentityUuidSchema.parse(value)),
              ]),
            ].sort()) {
              await beforeSql(tx)
              await tx.execute(
                sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${id}`},0))`,
              )
            }
          await beforeSql(tx)
          await assertAdultNamespaceOpen(tx, current.audit.actorId)
          const result = await work(
            tx,
            { ...current, beforeSql },
            new Date(current.assertCurrent()),
          )
          // Os gatilhos adiados dos recibos (0233) rodam no COMMIT, e o Postgres desliga o
          // statement_timeout antes do trabalho do COMMIT (finish_xact_command). Sem isto, um
          // COMMIT que começa dentro da janela podia esperar uma trava, terminar depois do prazo e
          // devolver sucesso, sem nenhuma conferência depois dele (o null do teste
          // creation-source-cut.test.ts:451). Os gatilhos adiados rodam aqui, num comando com o que
          // sobra da janela, e a janela é conferida depois deles; o COMMIT fica sem trabalho.
          if (write) {
            await beforeSql(tx)
            await tx.execute(sql`set constraints all immediate`)
          }
          current.assertCurrent()
          return result
        },
        write ? undefined : { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  } catch (error) {
    if (
      error instanceof LearningStorageUnavailableError ||
      error instanceof LearningIdentityUnavailableError ||
      sqlFailureMatches(error, ['55P03', '57014', '40001', 'PZ004'])
    )
      // A original (e a cadeia dela) segue em `cause`, só no processo.
      throw new CreationHistoryUnavailableError(error)
    throw error
  }
}

/** Relógio local de auditoria; não converte nem inventa datas históricas/geração Auth. */
export function creationHistoryAuditInstant(at: Date) {
  return at.toISOString().replace(/\.(\d{3})Z$/, '.$1000Z')
}
