import {
  AdultRemovalAdminPreflightSchema,
  AdultRemovalAdminRecoverySchema,
  AdultRemovalAdminStatusSchema,
} from '@sistemazero/core/account-removal/admin'
import { AdultRemovalCaseReceiptSchema } from '@sistemazero/core/account-removal/case'
import { AdultRemovalOperationReceiptSchema } from '@sistemazero/core/account-removal/confirmation'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import {
  adultRemovalPreflight,
  cancelAdultRemovalCase,
  captureAdultRemovalCase,
  confirmAdultRemoval,
  readAdultRemovalCase,
  readAdultRemovalOperation,
  readAdultRemovalRecovery,
} from '@/server/adult-removal'
import { forwardUpstream } from '@/server/forward'

const Uuid = IdentityUuidSchema
const Reason = z.string().trim().min(20).max(2000)
const Sha = z.string().regex(/^[0-9a-f]{64}$/)
// Corpo estrito: o navegador escolhe o passo e os IDs do pedido, nunca o alvo (vem do caminho).
const Body = z.discriminatedUnion('action', [
  z.strictObject({ action: z.literal('preflight') }),
  z.strictObject({
    action: z.literal('cancel'),
    caseId: Uuid,
    expectedScopeHash: Sha,
    reason: Reason,
  }),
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

const unavailable = () =>
  NextResponse.json(
    {
      error: {
        code: 'ADULT_REMOVAL_UNAVAILABLE',
        message:
          'Não foi possível conferir o estado desta conta. Consulte novamente antes de continuar.',
      },
    },
    { status: 503, headers: { 'cache-control': 'private, no-store' } },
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
  if (!parsed.success || !matches(parsed.data)) return unavailable()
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
  if (body.action === 'cancel') {
    // Case→target is immutable. Check that coordinate before mutating; Auth still
    // rechecks current own author/role/session and scope hash under its locks.
    const gate = checked(
      await readAdultRemovalCase(body.caseId),
      AdultRemovalCaseReceiptSchema,
      (value) => value.id === body.caseId && value.target.accountId === accountId.data,
    )
    if (gate.status >= 400) return gate
    const { action: _action, ...rest } = body
    return checked(
      await cancelAdultRemovalCase(rest),
      AdultRemovalCaseReceiptSchema,
      (value) =>
        value.id === body.caseId &&
        value.target.accountId === accountId.data &&
        value.state === 'cancelled',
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
  const search = new URL(req.url).searchParams
  if ([...search.keys()].some((key) => search.getAll(key).length !== 1)) return invalid()
  const query = z
    .union([
      z.strictObject({ operationId: Uuid }),
      z.strictObject({ caseId: Uuid }),
      z.strictObject({
        recovery: z.literal('1'),
        cursor: Uuid.optional(),
        limit: z.coerce.number().int().min(1).max(50).default(20),
      }),
    ])
    .safeParse(Object.fromEntries(search))
  if (!query.success) return invalid()
  if ('caseId' in query.data) {
    const caseId = query.data.caseId
    return checked(
      await readAdultRemovalCase(caseId),
      AdultRemovalCaseReceiptSchema,
      (value) => value.id === caseId && value.target.accountId === accountId.data,
    )
  }
  if ('recovery' in query.data) {
    const { recovery: _recovery, ...pagination } = query.data
    const response = await readAdultRemovalRecovery(accountId.data, pagination)
    // This query has an explicit empty page. An absent route is never that page.
    if (response.status === 404) return unavailable()
    return checked(
      response,
      AdultRemovalAdminRecoverySchema,
      (value) =>
        value.target.accountId === accountId.data &&
        (value.result.state === 'operation' ||
          (value.result.page.limit === pagination.limit &&
            value.result.cases.every(
              (item) => !pagination.cursor || item.receipt.id > pagination.cursor,
            ))),
    )
  }
  const operationId = query.data.operationId
  return checked(
    await readAdultRemovalOperation(operationId),
    AdultRemovalAdminStatusSchema,
    (value) =>
      value.operation.operationId === operationId &&
      value.operation.target.accountId === accountId.data,
  )
}
