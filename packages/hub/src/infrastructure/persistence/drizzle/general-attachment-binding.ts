import { and, eq, inArray } from 'drizzle-orm'
import { AttachmentNotFoundError } from '../../../domain/hub-errors'
import type { GeneralHubWork } from './general-subject-context'
import { requireGeneralContentSubject } from './general-subject-context'
import { attachments } from './schema'

/** Sujeito já travado; anexos ordenados e consumidos uma única vez na TX do conteúdo. */
export async function linkGeneralAttachments(
  scope: GeneralHubWork,
  ids: readonly string[],
  target: { kind: 'thread' | 'comment'; id: string },
) {
  if (!ids.length) return
  const ordered = [...new Set(ids)].sort()
  if (ordered.length !== ids.length) throw new AttachmentNotFoundError()
  await scope.budget()
  const rows = await scope.tx
    .select()
    .from(attachments)
    .where(inArray(attachments.id, ordered))
    .orderBy(attachments.id)
    .for('update')
  if (rows.length !== ordered.length) throw new AttachmentNotFoundError()
  for (const row of rows) {
    if (
      row.ownerId !== scope.subject.subjectId ||
      row.status !== 'pending_upload' ||
      row.threadId ||
      row.commentId
    )
      throw new AttachmentNotFoundError()
    await requireGeneralContentSubject(scope.tx, { kind: 'attachment', id: row.id }, scope.subject)
  }
  await scope.budget()
  const stored = await scope.tx
    .update(attachments)
    .set(
      target.kind === 'thread'
        ? { threadId: target.id, status: 'ready' }
        : { commentId: target.id, status: 'ready' },
    )
    .where(and(inArray(attachments.id, ordered), eq(attachments.status, 'pending_upload')))
    .returning({ id: attachments.id })
  if (stored.length !== ordered.length) throw new AttachmentNotFoundError()
  scope.assertCurrent()
}
