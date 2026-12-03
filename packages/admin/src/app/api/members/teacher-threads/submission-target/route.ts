import { ConversationSubmissionTargetSchema } from '@sistemazero/core/conversations'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { getSubmissionConversationTarget } from '@/server/teacher-threads'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url),
    userId = IdentityUuidSchema.safeParse(searchParams.get('userId')),
    blockId = IdentityUuidSchema.safeParse(searchParams.get('blockId'))
  if (!userId.success || !blockId.success)
    return NextResponse.json({ error: { code: 'VALIDATION_ERROR' } }, { status: 400 })
  const result = await getSubmissionConversationTarget(userId.data, blockId.data)
  if (result.status !== 200) return forwardUpstream(result)
  const parsed = ConversationSubmissionTargetSchema.safeParse(result.body)
  return parsed.success
    ? NextResponse.json(parsed.data, { headers: { 'cache-control': 'private, no-store' } })
    : NextResponse.json(
        {
          error: {
            code: 'UPSTREAM_ERROR',
            message: 'Não foi possível conferir o contexto da entrega.',
          },
        },
        { status: 502 },
      )
}
