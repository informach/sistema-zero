import 'server-only'
import {
  ConsentContextKindSchema,
  ConsentPolicyDocumentSchema,
  ConsentPolicyInspectionSchema,
  ConsentPolicyPageSchema,
  ConsentPolicyPublicationReceiptSchema,
  ConsentPolicyWithdrawalReceiptSchema,
  ConsentPurposeSchema,
  CreateConsentPolicyCommandSchema,
  PublishConsentPolicyCommandSchema,
  WithdrawConsentPolicyCommandSchema,
} from '@sistemazero/core/consents'
import { FamilyPageRequestSchema } from '@sistemazero/core/family-identity'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import * as policies from './consent-policies'
import { forwardUpstream } from './forward'
import type { GatewayResponse } from './gateway'

type Context = { params: Promise<{ policyId: string }> }
interface BoundarySchema<T> {
  safeParse(input: unknown): { success: true; data: T } | { success: false }
}
function privateResponse(response: NextResponse) {
  response.headers.set('cache-control', 'private, no-store')
  return response
}
function error(code: string, message: string, status = 400) {
  return privateResponse(NextResponse.json({ error: { code, message } }, { status }))
}
function badRequest() {
  return error('VALIDATION_ERROR', 'Revise os campos do texto de autorização.')
}
function scope(request: Request) {
  return new URL(request.url).searchParams.get('audience') === 'kids'
    ? null
    : error(
        'COMMUNITY_REQUIRED',
        'Abra a Comunidade dos Criadores para gerenciar estas autorizações.',
      )
}
function validated<T>(result: GatewayResponse, schema: BoundarySchema<T>) {
  if (result.status >= 400) return privateResponse(forwardUpstream(result))
  if (result.status >= 200 && result.status < 300) {
    const parsed = schema.safeParse(result.body)
    if (parsed.success)
      return privateResponse(NextResponse.json(parsed.data, { status: result.status }))
  }
  return error('UPSTREAM_ERROR', 'Não conseguimos confirmar os dados das autorizações.', 502)
}
async function body(
  request: Request,
): Promise<{ ok: true; value: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, value: await readJsonBodyWithLimit(request, 128 * 1024, request.signal) }
  } catch (cause) {
    request.signal.throwIfAborted()
    return {
      ok: false,
      response:
        cause instanceof RequestBodyTooLargeError
          ? error('PAYLOAD_TOO_LARGE', 'O texto ultrapassa o tamanho permitido.', 413)
          : badRequest(),
    }
  }
}
export async function listPolicies(request: Request) {
  const unavailable = scope(request)
  if (unavailable) return unavailable
  const params = new URL(request.url).searchParams,
    rawLimit = params.get('limit')
  if (rawLimit !== null && !/^\d+$/.test(rawLimit)) return badRequest()
  const page = FamilyPageRequestSchema.safeParse({
    limit: rawLimit === null ? 25 : Number(rawLimit),
    after: params.get('after'),
  })
  const purpose = params.has('purpose')
    ? ConsentPurposeSchema.safeParse(params.get('purpose'))
    : null
  const kind = params.has('contextKind')
    ? ConsentContextKindSchema.safeParse(params.get('contextKind'))
    : null
  if (!page.success || (purpose && !purpose.success) || (kind && !kind.success)) return badRequest()
  const result = await policies.listConsentPolicies(
    {
      ...page.data,
      ...(purpose?.success ? { purpose: purpose.data } : {}),
      ...(kind?.success ? { contextKind: kind.data } : {}),
    },
    request.signal,
  )
  return validated(result, ConsentPolicyPageSchema)
}
export async function createPolicy(request: Request) {
  const unavailable = scope(request)
  if (unavailable) return unavailable
  const input = await body(request)
  if (!input.ok) return input.response
  const command = CreateConsentPolicyCommandSchema.safeParse(input.value)
  if (!command.success) return badRequest()
  return validated(
    await policies.createConsentPolicy(command.data, request.signal),
    ConsentPolicyDocumentSchema,
  )
}
export async function inspectPolicy(request: Request, context: Context) {
  const unavailable = scope(request)
  if (unavailable) return unavailable
  const policyId = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!policyId.success) return badRequest()
  return validated(
    await policies.inspectConsentPolicy(policyId.data, request.signal),
    ConsentPolicyInspectionSchema,
  )
}
export async function publishPolicy(request: Request, context: Context) {
  const unavailable = scope(request)
  if (unavailable) return unavailable
  const policyId = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!policyId.success) return badRequest()
  const input = await body(request)
  if (!input.ok) return input.response
  const command = PublishConsentPolicyCommandSchema.safeParse(input.value)
  if (!command.success || command.data.policyId !== policyId.data) return badRequest()
  return validated(
    await policies.publishConsentPolicy(command.data, request.signal),
    ConsentPolicyPublicationReceiptSchema,
  )
}
export async function withdrawPolicy(request: Request, context: Context) {
  const unavailable = scope(request)
  if (unavailable) return unavailable
  const policyId = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!policyId.success) return badRequest()
  const input = await body(request)
  if (!input.ok) return input.response
  const command = WithdrawConsentPolicyCommandSchema.safeParse(input.value)
  if (!command.success || command.data.policyId !== policyId.data) return badRequest()
  return validated(
    await policies.withdrawConsentPolicy(command.data, request.signal),
    ConsentPolicyWithdrawalReceiptSchema,
  )
}
