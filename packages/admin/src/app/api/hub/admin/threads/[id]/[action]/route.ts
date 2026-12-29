import { NextResponse } from 'next/server'
import { z } from 'zod'
import { forwardUpstream } from '@/server/forward'
import { threadAction } from '@/server/hub'

const ALLOWED = new Set(['approve', 'reject', 'hide', 'delete', 'pin', 'unpin', 'lock', 'unlock'])

export async function POST(req: Request, ctx: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await ctx.params
  if (!ALLOWED.has(action)) {
    return NextResponse.json({ error: { code: 'INVALID_ACTION' } }, { status: 400 })
  }
  // `hide`/`reject` podem carregar um `reason` OPCIONAL (recado ao aluno no Mural kids).
  const raw = await req.json().catch(() => null)
  const parsed = z
    .strictObject({
      reason: z.string().trim().max(1000).optional(),
      operationId: z.string().uuid().optional(),
    })
    .safeParse(raw ?? {})
  if (!parsed.success)
    return NextResponse.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 })
  const { status, body } = await threadAction(
    id,
    action,
    parsed.data.reason,
    parsed.data.operationId,
  )
  return forwardUpstream({ status, body })
}
