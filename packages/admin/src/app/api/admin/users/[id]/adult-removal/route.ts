import {
  AdultRemovalAdminPreflightSchema,
  AdultRemovalAdminStatusSchema,
} from '@sistemazero/core/account-removal/admin'
import { AdultRemovalCaseReceiptSchema } from '@sistemazero/core/account-removal/case'
import { AdultRemovalOperationReceiptSchema } from '@sistemazero/core/account-removal/confirmation'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  adultRemovalPreflight,
  captureAdultRemovalCase,
  confirmAdultRemoval,
  readAdultRemovalOperation,
} from '@/server/adult-removal'
import { forwardUpstream } from '@/server/forward'

const Uuid = IdentityUuidSchema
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
    { status: 400, headers: { 'cache-control': 'private, no-store' } },
  )

function checked<T>(
  result: { status: number; body: unknown },
  schema: z.ZodType<T>,
  matches: (data: T) => boolean,
) {
  if (result.status >= 400) {
    const response = forwardUpstream(result)
    response.headers.set('cache-control', 'private, no-store')
    return response
  }
  const parsed = schema.safeParse(result.body)
  if (!parsed.success || !matches(parsed.data))
    return NextResponse.json(
      {
        error: {
          code: 'ADULT_REMOVAL_UNAVAILABLE',
          message:
            'Não foi possível conferir o estado desta conta. Consulte novamente antes de continuar.',
        },
      },
      { status: 503, headers: { 'cache-control': 'private, no-store' } },
    )
  return NextResponse.json(parsed.data, {
    status: result.status,
    headers: { 'cache-control': 'private, no-store' },
  })
}

/** Remoção adulta V2 da conta `[id]` (superadmin; o gateway e o Auth re-checam). */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const accountId = Uuid.safeParse((await params).id)
  if (!accountId.success) return invalid()
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return invalid()
  const body = parsed.data
  if (body.action === 'preflight')
    return checked(
      await adultRemovalPreflight(accountId.data),
      AdultRemovalAdminPreflightSchema,
      (value) => value.preflight.request.target.accountId === accountId.data,
    )
  if (body.action === 'capture') {
    const { action: _action, ...rest } = body
    return checked(
      await captureAdultRemovalCase({ ...rest, accountId: accountId.data }),
      AdultRemovalCaseReceiptSchema,
      (value) => value.id === body.caseId && value.target.accountId === accountId.data,
    )
  }
  const { action: _action, ...rest } = body
  return checked(
    await confirmAdultRemoval({ ...rest, accountId: accountId.data }),
    AdultRemovalOperationReceiptSchema,
    (value) =>
      value.operationId === body.operationId &&
      value.caseId === body.caseId &&
      value.target.accountId === accountId.data,
  )
}

/** Acompanha a operação: confirmada, depois finalizada pelo worker do Auth. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const accountId = Uuid.safeParse((await params).id)
  if (!accountId.success) return invalid()
  const operationId = Uuid.safeParse(new URL(req.url).searchParams.get('operationId'))
  if (!operationId.success) return invalid()
  return checked(
    await readAdultRemovalOperation(operationId.data),
    AdultRemovalAdminStatusSchema,
    (value) =>
      value.operation.operationId === operationId.data &&
      value.operation.target.accountId === accountId.data,
  )
}
