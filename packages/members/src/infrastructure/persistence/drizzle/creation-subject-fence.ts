import { ForbiddenError } from '@sistemazero/core/http'
import { sql } from 'drizzle-orm'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import type { Database } from './db'

type Executor = Pick<Database, 'execute'>

/**
 * A cerca das criações de um perfil: a linha canônica e se ela já tem `deleted_at` (a mesma que os
 * escritores canônicos leem em `accountClosed`). `null` = o perfil não tem linha canônica.
 */
export async function readLearnerCreationFence(
  tx: Executor,
  profileId: string,
): Promise<{ creator: string | null; fenced: boolean } | null> {
  const [profile] = await tx.execute<{ creator: string | null; fenced: boolean }>(
    sql`select creator_account_snapshot_id::text as creator, deleted_at is not null as fenced from members.canonical_learner_profiles where profile_id=${profileId}::uuid`,
  )
  return profile ?? null
}

/**
 * Virada, peça 1 (revisão): o construtor do Estúdio não abre trabalho novo para um sujeito cercado.
 * O perfil toma a trava `learner-profile` depois da `members-account` (a mesma ordem do apagamento
 * das criações), então um pedido que espera o apagamento enxerga a cerca quando ele termina. O
 * adulto lê o namespace encerrado (cerca da conta ou remoção adulta).
 */
export async function assertCreationSubjectOpen(
  tx: Executor,
  actor: { accountId: string; userId: string; audience?: 'kids' | 'adult' },
) {
  if (actor.audience === 'adult') {
    if (await isAdultNamespaceClosed(tx, actor.accountId))
      throw new ForbiddenError('Este acesso adulto foi encerrado.')
    return
  }
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`learner-profile:${actor.userId}`},0))`,
  )
  if ((await readLearnerCreationFence(tx, actor.userId))?.fenced)
    throw new ForbiddenError('Este perfil foi excluído.')
}
