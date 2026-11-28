import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { commentAction } from '@/server/hub'

const ALLOWED = new Set(['approve', 'reject', 'hide', 'delete'])

export async function POST(req: Request, ctx: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await ctx.params
  if (!ALLOWED.has(action)) {
    return NextResponse.json({ error: { code: 'INVALID_ACTION' } }, { status: 400 })
  }
  // O motivo OPCIONAL que a pessoa lê em Avisos da equipe (lote 7), como na rota do tópico.
  const raw = await req.json().catch(() => null)
  const reason =
    raw && typeof (raw as { reason?: unknown }).reason === 'string'
      ? (raw as { reason: string }).reason.trim().slice(0, 1000) || undefined
      : undefined
  const { status, body } = await commentAction(id, action, reason)
  return forwardUpstream({ status, body })
}
