import { ForbiddenError } from '@sistemazero/core/http'
import { sql } from 'drizzle-orm'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import type { Database } from './db'

type Executor = Pick<Database, 'execute'>

export interface LearnerCreationFence {
  /** A linha canônica do perfil, quando existe (`fenced` = já tem `deleted_at`). */
  canonical: { creator: string | null; fenced: boolean } | null
  /** A cerca do perfil sem linha canônica (`learner_profile_erasure_fences`). */
  erasureFence: boolean
}

/**
 * As cercas das criações de um perfil numa leitura só: a linha canônica (com `deleted_at`, a mesma
 * que os escritores canônicos leem em `accountClosed`) e a cerca do perfil sem linha canônica, que o
 * par da exclusão da criança grava para o perfil só legado.
 */
export async function readLearnerCreationFence(
  tx: Executor,
  profileId: string,
): Promise<LearnerCreationFence> {
  const [row] = await tx.execute<{
    canonical: boolean
    creator: string | null
    fenced: boolean
    erasure_fence: boolean
  }>(
    sql`select c.profile_id is not null as canonical, c.creator_account_snapshot_id::text as creator, coalesce(c.deleted_at is not null, false) as fenced, exists(select 1 from members.learner_profile_erasure_fences f where f.profile_id=p.id) as erasure_fence from (select ${profileId}::uuid as id) p left join members.canonical_learner_profiles c on c.profile_id=p.id`,
  )
  return {
    canonical: row?.canonical
      ? { creator: row.creator ?? null, fenced: row.fenced === true }
      : null,
    erasureFence: row?.erasure_fence === true,
  }
}

/**
 * Virada, peça 1 (revisão): o construtor do Estúdio não abre trabalho novo para um sujeito cercado.
 * O perfil toma a trava `learner-profile` depois da `members-account` (a mesma ordem do apagamento
 * das criações), então um pedido que espera o apagamento enxerga a cerca quando ele termina; recusa
 * com a linha canônica cercada ou com a cerca do perfil sem linha canônica. O adulto lê o namespace
 * encerrado (cerca da conta ou remoção adulta).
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
  const fence = await readLearnerCreationFence(tx, actor.userId)
  if (fence.canonical?.fenced || fence.erasureFence)
    throw new ForbiddenError('Este perfil foi excluído.')
}
