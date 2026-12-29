import { and, eq, inArray, isNull, sql } from 'drizzle-orm'
import type { DeleteOwnCommentOutcome } from '../../../domain/ports/thread-repository.port'
import { lockContentThread } from './content-lock'
import type { Database } from './db'
import { comments, threads } from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * O autor apaga a própria resposta (Mesa da família, lote 5). Apagamento LÓGICO: a linha fica com
 * `status = 'deleted'`, `author_deleted_at` e o texto (denúncias pendentes e registros de
 * moderação apontam para ela); só a leitura do aluno esconde o texto. A ordem de trava é a de toda
 * escrita de comentário: post → comentário. Tira 1 do `comment_count` só quando estava visível
 * (o pendente nunca contou) e não mexe no `last_activity_at` (apagar não é atividade nova, e
 * voltar o relógio reordenaria a lista dos outros).
 *
 * Quem chama já conferiu que o ator é o AUTOR (sujeito do vínculo); aqui ainda se confere o dono
 * gravado na linha, para a equipe nunca apagar por esta via.
 */
export async function deleteOwnCommentInTransaction(
  tx: Transaction,
  input: {
    commentId: string
    expectedChannelId: string
    now: Date
    author: { authorId: string; authorAccountId: string | null }
  },
): Promise<DeleteOwnCommentOutcome> {
  const [parent] = await tx
    .select({ threadId: comments.threadId })
    .from(comments)
    .where(eq(comments.id, input.commentId))
    .limit(1)
  if (!parent) return 'not_found'
  const thread = await lockContentThread(tx, parent.threadId)
  if (!thread) return 'not_found'
  if (thread.channelId !== input.expectedChannelId) return 'conflict'
  const [stored] = await tx
    .select()
    .from(comments)
    .where(eq(comments.id, input.commentId))
    .limit(1)
    .for('update')
  if (
    !stored ||
    stored.authorId !== input.author.authorId ||
    stored.authorAccountId !== input.author.authorAccountId
  )
    return 'not_found'
  if (stored.authorDeletedAt) return 'already_deleted'
  if (stored.movedAt !== null || (stored.status !== 'visible' && stored.status !== 'pending'))
    return 'not_found'
  const changed = await tx
    .update(comments)
    .set({
      status: 'deleted',
      authorDeletedAt: new Date(input.now.getTime()),
      version: sql`${comments.version} + 1`,
    })
    .where(
      and(
        eq(comments.id, stored.id),
        inArray(comments.status, ['visible', 'pending']),
        isNull(comments.authorDeletedAt),
        isNull(comments.movedAt),
      ),
    )
    .returning({ id: comments.id })
  if (changed.length === 0) return 'not_found'
  if (stored.status === 'visible')
    await tx
      .update(threads)
      .set({ commentCount: sql`greatest(0, ${threads.commentCount} - 1)` })
      .where(eq(threads.id, thread.id))
  return 'deleted'
}
