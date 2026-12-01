import { isPintaLessonDelivery } from '@sistemazero/core/learning'
import { createPintaLessonReviewRead } from '@sistemazero/member-shell/server/pinta-lesson-read-view'
import { z } from 'zod'
import { getMasterySubmission } from '@/server/masteries'
import { r2PresignGetUgc } from '@/server/r2'

export const GET = createPintaLessonReviewRead(async ({ id }: { id: string }, version) => {
  if (!z.uuid().safeParse(id).success || version !== 'current')
    return { ok: false, status: 400, body: { error: { code: 'VALIDATION_ERROR' } } }
  const result = await getMasterySubmission(id)
  if (result.status !== 200) return { ok: false, status: result.status, body: result.body }
  const payload = result.body.evidence.payload
  const snapshot =
    payload && typeof payload === 'object' && 'project' in payload ? payload.project : null
  if (!isPintaLessonDelivery(snapshot))
    return { ok: false, status: 409, body: { error: { code: 'PINTA_COPY_CHANGED' } } }
  return {
    ok: true,
    owner: { userId: result.body.userId, blockId: snapshot.source.itemId },
    snapshot,
  }
}, r2PresignGetUgc)
