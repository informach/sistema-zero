import { eq, sql } from 'drizzle-orm'
import type { ContentMutationScope } from '../../../domain/ports/thread-repository.port'
import type { Database } from './db'
import {
  channels,
  comments,
  spaces,
  studioPublicationReservations,
  type ThreadRow,
  threads,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

export async function lockStudioAccount(tx: Transaction, accountId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`hub-studio-account:${accountId}`}, 0))`,
  )
}

/** Ordem única: conta/reserva da publicação → post → comentários → reações/anexos. */
export async function lockContentThread(tx: Transaction, threadId: string) {
  const [reservation] = await tx
    .select()
    .from(studioPublicationReservations)
    .where(eq(studioPublicationReservations.threadId, threadId))
    .limit(1)
  if (reservation?.accountId) await lockStudioAccount(tx, reservation.accountId)
  if (reservation)
    await tx
      .select()
      .from(studioPublicationReservations)
      .where(eq(studioPublicationReservations.id, reservation.id))
      .for('update')
  const [thread] = await tx
    .select()
    .from(threads)
    .where(eq(threads.id, threadId))
    .for('update')
    .limit(1)
  return thread ?? null
}

export async function contentScopeMatches(
  tx: Transaction,
  thread: ThreadRow,
  scope?: ContentMutationScope,
) {
  if (!scope) return true // Exclusivo das operações de equipe com autoridade global.
  if ('channelId' in scope && thread.channelId !== scope.channelId) return false
  if (scope.kind === 'channel') return true
  const [space] = await tx
    .select({ id: spaces.id, institutionId: spaces.institutionId, kind: spaces.institutionKind })
    .from(channels)
    .innerJoin(spaces, eq(spaces.id, channels.spaceId))
    .where(eq(channels.id, thread.channelId))
    .limit(1)
  if (!space) return false
  return scope.kind === 'space'
    ? space.id === scope.spaceId
    : space.institutionId === scope.institutionId.toLowerCase() &&
        space.kind === scope.institutionKind
}

/** Efeitos de interação seguem a mesma cerca e ordem do conteúdo que os autorizou. */
export async function lockContentTarget(
  tx: Transaction,
  target: 'thread' | 'comment',
  id: string,
  scope?: ContentMutationScope,
) {
  const [parent] =
    target === 'comment'
      ? await tx
          .select({ threadId: comments.threadId })
          .from(comments)
          .where(eq(comments.id, id))
          .limit(1)
      : [{ threadId: id }]
  if (!parent) return null
  const thread = await lockContentThread(tx, parent.threadId)
  if (!thread || !(await contentScopeMatches(tx, thread, scope))) return null
  if (target === 'comment') {
    const [comment] = await tx
      .select()
      .from(comments)
      .where(eq(comments.id, id))
      .for('update')
      .limit(1)
    if (!comment || comment.movedAt !== null || comment.moderationSource === 'troca') return null
  }
  return thread
}
