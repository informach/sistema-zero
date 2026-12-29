import 'server-only'
import { InstantSchema, Sha256Schema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { GALLERY_STUDIO_SOURCE_LIMITS } from '@sistemazero/core/learning'
import { capturePrivateReviewReadWindow } from '@sistemazero/member-shell/server/pinta-lesson-read-view'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { type CallOpts, type GatewayResponse, gatewayFetch } from './gateway'
import { r2PresignGetUgc } from './r2'

const receipt = z.strictObject({
  item: z.strictObject({
    storageKey: z.string().min(1),
    parts: z
      .array(z.strictObject({ hash: Sha256Schema, storageKey: z.string().min(1) }))
      .max(GALLERY_STUDIO_SOURCE_LIMITS.parts),
  }),
  checkedAt: InstantSchema,
  validUntil: InstantSchema,
})

export function createConversationGalleryReviewRead(deps: {
  fetch: (path: string, options?: CallOpts) => Promise<GatewayResponse>
  sign: typeof r2PresignGetUgc
  clock?: () => number
}) {
  return async (request: Request, context: { params: Promise<{ id: string; itemId: string }> }) => {
    const respond = (status: number, body: unknown) =>
        NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } }),
      clock = deps.clock ?? Date.now,
      started = clock(),
      signal = AbortSignal.any([request.signal, AbortSignal.timeout(50_000)])
    try {
      const params = await context.params,
        query = new URL(request.url).searchParams,
        version = query.get('version') ?? 'current',
        requestId = query.get('requestId')
      if (
        !IdentityUuidSchema.safeParse(params.id).success ||
        !params.itemId ||
        params.itemId.length > 200 ||
        !IdentityUuidSchema.safeParse(requestId).success ||
        !['current', 'previous'].includes(version) ||
        [...query.keys()].some((key) => !['version', 'requestId'].includes(key))
      )
        return respond(400, { error: { code: 'VALIDATION_ERROR' } })
      signal.throwIfAborted()
      const result = await deps.fetch(
        `/members/admin/teacher-threads/${encodeURIComponent(params.id)}/submission/gallery/${encodeURIComponent(params.itemId)}`,
        { query: { version, requestId: requestId ?? '' }, signal },
      )
      signal.throwIfAborted()
      if (result.status !== 200) return respond(result.status, result.body)
      const parsed = receipt.safeParse(result.body)
      if (!parsed.success) return respond(503, { error: { code: 'GALLERY_REVIEW_UNAVAILABLE' } })
      const current = capturePrivateReviewReadWindow(
        { checkedAt: parsed.data.checkedAt, validUntil: parsed.data.validUntil },
        started,
        clock,
      )
      const sign = async (key: string) => {
        signal.throwIfAborted()
        current.assertCurrent()
        const url = await deps.sign(key, {
          expiresInSeconds: 300,
          responseContentType: 'application/gzip',
        })
        signal.throwIfAborted()
        current.assertCurrent()
        return url
      }
      const url = await sign(parsed.data.item.storageKey),
        parts = await Promise.all(
          parsed.data.item.parts.map(async (part) => ({
            hash: part.hash,
            url: await sign(part.storageKey),
          })),
        )
      current.assertCurrent()
      return respond(200, { url, parts })
    } catch {
      return respond(request.signal.aborted ? 499 : 503, {
        error: {
          code: request.signal.aborted ? 'REQUEST_CANCELLED' : 'GALLERY_REVIEW_UNAVAILABLE',
        },
      })
    }
  }
}
export const conversationGalleryReviewRead = createConversationGalleryReviewRead({
  fetch: gatewayFetch,
  sign: r2PresignGetUgc,
})
