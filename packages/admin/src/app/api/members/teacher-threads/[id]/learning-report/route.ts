import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { readConversationLearningReport } from '@/server/teacher-threads'
export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  if (!IdentityUuidSchema.safeParse(id).success)
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
  return forwardUpstream(await readConversationLearningReport(id, req.signal))
}
