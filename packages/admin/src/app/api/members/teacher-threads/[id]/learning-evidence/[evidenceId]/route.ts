import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { readConversationEvidenceDetail } from '@/server/teacher-threads'
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string; evidenceId: string }> },
) {
  const { id, evidenceId } = await context.params
  if (![id, evidenceId].every((value) => IdentityUuidSchema.safeParse(value).success))
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
  return forwardUpstream(await readConversationEvidenceDetail(id, evidenceId))
}
