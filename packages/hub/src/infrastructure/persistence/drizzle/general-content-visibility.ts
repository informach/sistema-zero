import { eq } from 'drizzle-orm'
import { ThreadNotFoundError } from '../../../domain/hub-errors'
import type { HubActorIdentityContext } from '../../../domain/identity/hub-actor-identity'
import { sameHubSubject } from '../../../domain/identity/hub-general-context'
import type { GeneralHubWork } from './general-subject-context'
import { readGeneralContentSubject } from './general-subject-context'
import { comments, type ThreadRow } from './schema'
/** Releitura sob a trava do conteúdo: um hide entre o precheck e o efeito não concede interação. */
export async function assertGeneralTargetVisible(
  scope: GeneralHubWork,
  current: HubActorIdentityContext,
  thread: ThreadRow,
  target: 'thread' | 'comment',
  targetId: string,
) {
  const visible = async (kind: 'thread' | 'comment', id: string, status: string) => {
    if (status === 'visible') return
    if (status !== 'pending') throw new ThreadNotFoundError()
    if (
      current.kind === 'adult_account' &&
      ['admin', 'superadmin', 'staff'].includes(current.currentRole)
    )
      return
    await scope.budget()
    const binding = await readGeneralContentSubject(scope.tx, { kind, id })
    if (!binding || !sameHubSubject(binding, scope.subject)) throw new ThreadNotFoundError()
  }
  await visible('thread', thread.id, thread.status)
  if (target === 'comment') {
    await scope.budget()
    const [comment] = await scope.tx
      .select()
      .from(comments)
      .where(eq(comments.id, targetId))
      .limit(1)
    if (!comment || comment.threadId !== thread.id || comment.movedAt !== null)
      throw new ThreadNotFoundError()
    await visible('comment', comment.id, comment.status)
  }
}
