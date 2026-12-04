import { ConversationSubmissionViewSchema } from '@sistemazero/core/conversations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { forwardUpstream } from '@/server/forward'
import { gatewayFetch } from '@/server/gateway'

const command = z.strictObject({
  expectedRevision: z.string().regex(/^[a-f0-9]{64}$/),
  reviewed: z.boolean(),
})
export async function POST(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params,
    body = command.safeParse(await req.json().catch(() => null))
  if (!IdentityUuidSchema.safeParse(id).success || !body.success)
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
  const result = await gatewayFetch(
    `/members/admin/teacher-threads/${encodeURIComponent(id)}/submission/review`,
    { method: 'POST', body: body.data, signal: req.signal },
  )
  if (result.status !== 200) return forwardUpstream(result)
  const parsed = ConversationSubmissionViewSchema.safeParse(result.body)
  return parsed.success
    ? NextResponse.json(parsed.data, { headers: { 'cache-control': 'private, no-store' } })
    : NextResponse.json({ error: { code: 'UPSTREAM_ERROR' } }, { status: 502 })
}
