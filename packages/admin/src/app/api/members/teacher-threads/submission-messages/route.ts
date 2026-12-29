import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { forwardUpstream } from '@/server/forward'
import { postSubmissionConversation } from '@/server/teacher-threads'

const command = z.strictObject({
  id: IdentityUuidSchema,
  userId: IdentityUuidSchema,
  blockId: IdentityUuidSchema,
  body: z.string().trim().min(1).max(8000),
})
export async function POST(req: Request) {
  const parsed = command.safeParse(await req.json().catch(() => null))
  if (!parsed.success)
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
  return forwardUpstream(await postSubmissionConversation(parsed.data))
}
