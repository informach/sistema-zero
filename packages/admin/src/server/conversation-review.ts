import 'server-only'
import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { pintaLessonDeliveryForOwner } from '@sistemazero/core/learning'
import { createPintaLessonReviewRead } from '@sistemazero/member-shell/server/pinta-lesson-read-view'
import { z } from 'zod'
import { gatewayFetch } from './gateway'
import { r2PresignGetUgc } from './r2'

const receipt = z.strictObject({
  owner: z.strictObject({ userId: IdentityUuidSchema, blockId: IdentityUuidSchema }),
  snapshot: z.unknown(),
  checkedAt: InstantSchema,
  validUntil: InstantSchema,
})

/** The containing record is resolved by Members; browser owner IDs and storage keys are never accepted. */
export function createConversationPintaReviewRead(kind: 'submission' | 'evidence') {
  return createPintaLessonReviewRead(
    async ({ id, evidenceId }: { id: string; evidenceId?: string }, version, signal, query) => {
      if (
        !IdentityUuidSchema.safeParse(id).success ||
        [...query.keys()].some(
          (key) => !['version', 'requestId', 'copyGeneration'].includes(key),
        ) ||
        (kind === 'evidence' &&
          (version !== 'current' || !IdentityUuidSchema.safeParse(evidenceId).success))
      )
        return { ok: false, status: 400, body: { error: { code: 'VALIDATION_ERROR' } } }
      const path =
        kind === 'submission'
          ? `/members/admin/teacher-threads/${encodeURIComponent(id)}/submission/pinta-review`
          : `/members/admin/teacher-threads/${encodeURIComponent(id)}/learning-evidence/${encodeURIComponent(evidenceId ?? '')}/pinta-review`
      const response = await gatewayFetch(path, {
        signal,
        ...(kind === 'submission' ? { query: { version } } : {}),
      })
      if (response.status !== 200)
        return { ok: false, status: response.status, body: response.body }
      const parsed = receipt.safeParse(response.body)
      if (!parsed.success)
        return { ok: false, status: 503, body: { error: { code: 'PINTA_REVIEW_UNAVAILABLE' } } }
      const snapshot = pintaLessonDeliveryForOwner(parsed.data.snapshot, parsed.data.owner)
      if (!snapshot)
        return { ok: false, status: 409, body: { error: { code: 'PINTA_COPY_CHANGED' } } }
      return {
        ok: true,
        owner: parsed.data.owner,
        snapshot,
        window: { checkedAt: parsed.data.checkedAt, validUntil: parsed.data.validUntil },
      }
    },
    r2PresignGetUgc,
    { requireWindow: true },
  )
}
