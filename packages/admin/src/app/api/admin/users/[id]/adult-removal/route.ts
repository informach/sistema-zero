import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  adultRemovalPreflight,
  captureAdultRemovalCase,
  confirmAdultRemoval,
  readAdultRemovalOperation,
} from '@/server/adult-removal'
import { forwardUpstream } from '@/server/forward'

const Uuid = z.uuid()
const Reason = z.string().trim().min(20).max(2000)
const Sha = z.string().regex(/^[0-9a-f]{64}$/)
// Corpo estrito: o navegador escolhe o passo e os IDs do pedido, nunca o alvo (vem do caminho).
const Body = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('preflight') }),
  z.strictObject({
    action: z.literal('capture'),
    caseId: Uuid,
    expectedAccountVersion: z.number().int().min(0).max(2_147_483_647),
    expectedAccountCreatedAt: z.string().max(40),
    reason: Reason,
  }),
  z.strictObject({
    action: z.literal('confirm'),
    operationId: Uuid,
    caseId: Uuid,
    expectedCaptureHash: Sha,
    expectedScopeHash: Sha,
    reason: Reason,
  }),
])
const invalid = () =>
  NextResponse.json(
    { error: { code: 'VALIDATION_ERROR', message: 'Confira os dados da remoção.' } },
    { status: 400 },
  )

/** Remoção adulta V2 da conta `[id]` (superadmin; o gateway e o Auth re-checam). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const accountId = Uuid.safeParse((await params).id)
  if (!accountId.success) return invalid()
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalid()
  const body = parsed.data
  if (body.action === 'preflight')
    return forwardUpstream(await adultRemovalPreflight(accountId.data))
  if (body.action === 'capture') {
    const { action: _action, ...rest } = body
    return forwardUpstream(await captureAdultRemovalCase({ ...rest, accountId: accountId.data }))
  }
  const { action: _action, ...rest } = body
  return forwardUpstream(await confirmAdultRemoval({ ...rest, accountId: accountId.data }))
}

/** Acompanha a operação: confirmada, depois finalizada pelo worker do Auth. */
export async function GET(req: Request) {
  const operationId = Uuid.safeParse(new URL(req.url).searchParams.get('operationId'))
  if (!operationId.success) return invalid()
  return forwardUpstream(await readAdultRemovalOperation(operationId.data))
}
