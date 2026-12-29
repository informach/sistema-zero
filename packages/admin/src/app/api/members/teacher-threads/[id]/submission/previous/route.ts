import { ConversationPreviousSubmissionSchema } from '@sistemazero/core/conversations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { gatewayFetch } from '@/server/gateway'
export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  if (!IdentityUuidSchema.safeParse(id).success)
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
  const result = await gatewayFetch(
    `/members/admin/teacher-threads/${encodeURIComponent(id)}/submission/previous`,
    { signal: req.signal },
  )
  if (result.status !== 200) return forwardUpstream(result)
  const parsed = ConversationPreviousSubmissionSchema.safeParse(result.body)
  return parsed.success
    ? NextResponse.json(parsed.data, { headers: { 'cache-control': 'private, no-store' } })
    : NextResponse.json({ error: { code: 'UPSTREAM_ERROR' } }, { status: 502 })
}
