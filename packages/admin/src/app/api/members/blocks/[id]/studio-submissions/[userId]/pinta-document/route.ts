import { createPintaLessonReviewRead } from '@sistemazero/member-shell/server/pinta-lesson-read-view'
import { z } from 'zod'
import { getStudioSubmission, getStudioSubmissionPrevious } from '@/server/members'
import { r2PresignGetUgc } from '@/server/r2'

/** The backend reauthorizes staff access; no storage key comes from the browser. */
export const GET = createPintaLessonReviewRead(
  async ({ id, userId }: { id: string; userId: string }, version) => {
    if (![id, userId].every((value) => z.uuid().safeParse(value).success))
      return { ok: false, status: 400, body: { error: { code: 'VALIDATION_ERROR' } } }
    const result =
      version === 'previous'
        ? await getStudioSubmissionPrevious(id, userId)
        : await getStudioSubmission(id, userId)
    if (result.status !== 200) return { ok: false, status: result.status, body: result.body }
    return { ok: true, owner: { userId, blockId: id }, snapshot: result.body.project }
  },
  r2PresignGetUgc,
)
