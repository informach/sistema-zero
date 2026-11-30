import { isPintaLessonDelivery, type LessonEvidence } from '@sistemazero/core/learning'
import { createPintaLessonReviewRead } from '@sistemazero/member-shell/server/pinta-lesson-read-view'
import { z } from 'zod'
import { gatewayFetch } from '@/server/gateway'
import { r2PresignGetUgc } from '@/server/r2'

export const GET = createPintaLessonReviewRead(
  async ({ id, evidenceId }: { id: string; evidenceId: string }, version, signal, query) => {
    const owner = z.object({ userId: z.uuid(), accountId: z.uuid() }).safeParse({
      userId: query.get('userId'),
      accountId: query.get('accountId'),
    })
    if (
      !owner.success ||
      version !== 'current' ||
      ![id, evidenceId].every((value) => z.uuid().safeParse(value).success)
    )
      return { ok: false, status: 400, body: { error: { code: 'VALIDATION_ERROR' } } }
    const result = await gatewayFetch<LessonEvidence>(
      '/members/admin/lessons/' +
        encodeURIComponent(id) +
        '/learning-evidence/' +
        encodeURIComponent(evidenceId),
      { query: owner.data, signal },
    )
    if (result.status !== 200) return { ok: false, status: result.status, body: result.body }
    const payload = result.body.payload
    const snapshot =
      payload && typeof payload === 'object' && 'project' in payload ? payload.project : null
    if (
      !isPintaLessonDelivery(snapshot) ||
      (result.body.blockId !== null && result.body.blockId !== snapshot.source.itemId)
    )
      return { ok: false, status: 409, body: { error: { code: 'PINTA_COPY_CHANGED' } } }
    return {
      ok: true,
      owner: { userId: owner.data.userId, blockId: snapshot.source.itemId },
      snapshot,
    }
  },
  r2PresignGetUgc,
)
