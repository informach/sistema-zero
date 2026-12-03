import { and, eq, inArray, sql } from 'drizzle-orm'
import type { ContentMutationScope, ContentTransitionOutcome } from '../../../domain/ports/thread-repository.port'
import { COMMENT_HIDDEN_BY_MOVE, type Thread, type Comment } from '../../../domain/thread/thread'
import { contentScopeMatches, lockContentThread } from './content-lock'
import type { Database } from './db'
import { channels, comments, spaces, studioArtifactCleanups, studioPublicationReservations, threads } from './schema'
type Transaction=Parameters<Parameters<Database['transaction']>[0]>[0]

/** SQL extraído literalmente: mesma ordem, predicados e efeitos de publicação/retirada. */
export async function transitionThreadInTransaction(tx:Transaction,id:string,status:Thread['status'],fromStatuses:readonly Thread['status'][],now:Date,bumpActivity=false,scope?:ContentMutationScope):Promise<ContentTransitionOutcome> {
    const transitionAt = new Date(now.getTime())
    const allowedStatuses = [...fromStatuses]
    const set: Partial<typeof threads.$inferInsert> = { status }
    if (bumpActivity) set.lastActivityAt = transitionAt

      const current = await lockContentThread(tx, id)
      if (!current || !(await contentScopeMatches(tx, current, scope))) return 'not_found'
      // Finalize and moderation use reservation -> thread order. Never revive a retired ID.
      const [reservation] = await tx
        .select()
        .from(studioPublicationReservations)
        .where(eq(studioPublicationReservations.threadId, id))
        .limit(1)
      const [changed] = await tx
        .update(threads)
        .set(set)
        .where(and(eq(threads.id, id), inArray(threads.status, allowedStatuses)))
        .returning()
      if (!changed) {
        const [existing] = await tx
          .select({ id: threads.id })
          .from(threads)
          .where(eq(threads.id, id))
          .limit(1)
        return existing ? 'invalid_state' : 'not_found'
      }
      if ((status === 'deleted' || status === 'rejected') && changed.showcaseSourceKey)
        // Post terminal deixa de representar o projeto: a próxima publicação cria um novo.
        await tx.update(threads).set({ showcaseSourceKey: null }).where(eq(threads.id, changed.id))
      if ((status === 'deleted' || status === 'rejected') && changed.isShowcase && changed.playId) {
        if (reservation)
          await tx
            .update(studioPublicationReservations)
            .set({ phase: 'retired', updatedAt: transitionAt })
            .where(eq(studioPublicationReservations.id, reservation.id))
        const [scope] = await tx
          .select({ audience: spaces.audience })
          .from(channels)
          .innerJoin(spaces, eq(channels.spaceId, spaces.id))
          .where(eq(channels.id, changed.channelId))
          .limit(1)
        if (!scope) throw new Error('A vitrine não possui audiência para limpeza.')
        await tx
          .insert(studioArtifactCleanups)
          .values({
            threadId: changed.id,
            authorId: changed.authorId,
            playId: changed.playId,
            coverUrl: changed.coverImageUrl,
            audience: scope.audience,
            nextAttemptAt: transitionAt,
          })
          .onConflictDoNothing({ target: studioArtifactCleanups.threadId })
      }
      return 'updated'

}

export async function transitionCommentInTransaction(tx:Transaction,id:string,status:Comment['status'],fromStatuses:readonly Comment['status'][],now:Date,scope?:ContentMutationScope):Promise<ContentTransitionOutcome> {

      // Ler o pai não toma lock no comentário. A ordem é sempre post → comentário, também
      // quando a aprovação disputa com troca de mural ou outra atualização de contador.
      const [parent] = await tx
        .select({ threadId: comments.threadId })
        .from(comments)
        .where(eq(comments.id, id))
        .limit(1)
      if (!parent) return 'not_found'
      const thread = await lockContentThread(tx, parent.threadId)
      if (!thread || !(await contentScopeMatches(tx, thread, scope))) return 'not_found'
      const [c] = await tx.select().from(comments).where(eq(comments.id, id)).limit(1).for('update')
      if (!c) return 'not_found'
      if (!fromStatuses.includes(c.status)) return 'invalid_state'
      if (
        status === 'visible' &&
        (c.movedAt !== null ||
          c.moderationSource === COMMENT_HIDDEN_BY_MOVE ||
          (c.originChannelId !== null && c.originChannelId !== thread.channelId))
      )
        return 'invalid_state'
      await tx.update(comments).set({ status }).where(eq(comments.id, id))
      // Aprovar (→ visible) conta o comentário; ocultar/apagar um visível descontigura.
      if (status === 'visible' && c.status !== 'visible') {
        await tx
          .update(threads)
          .set({ commentCount: sql`${threads.commentCount} + 1`, lastActivityAt: now })
          .where(eq(threads.id, c.threadId))
      } else if (status !== 'visible' && c.status === 'visible') {
        await tx
          .update(threads)
          .set({ commentCount: sql`greatest(${threads.commentCount} - 1, 0)` })
          .where(eq(threads.id, c.threadId))
      }
      return 'updated'

}
