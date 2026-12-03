import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { readConversationEvidence } from '@/server/teacher-threads'
export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params,
    beforeId = new URL(req.url).searchParams.get('beforeId') ?? undefined
  if (
    !IdentityUuidSchema.safeParse(id).success ||
    (beforeId && !IdentityUuidSchema.safeParse(beforeId).success)
  )
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
  return forwardUpstream(await readConversationEvidence(id, beforeId))
}
