import 'server-only'
import {
  CreateGuardianshipPolicyCommandSchema,
  canonicalGuardianshipPolicy,
  GuardianshipPolicyDocumentSchema,
  GuardianshipPolicyFilterSchema,
  GuardianshipPolicyInspectionSchema,
  GuardianshipPolicyPageSchema,
  GuardianshipPolicyPublicationSchema,
  PublishGuardianshipPolicyCommandSchema,
  WithdrawGuardianshipPolicyCommandSchema,
} from '@sistemazero/core/guardianship'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { forwardUpstream } from './forward'
import type { GatewayResponse } from './gateway'
import * as policies from './guardianship-policies'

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
function invalid() {
  return error('VALIDATION_ERROR', 'Revise o texto e as regras de responsabilidade.')
}
function scope(request: Request) {
  const values = new URL(request.url).searchParams.getAll('audience')
  return values.length === 1 && values[0] === 'kids'
    ? null
    : error('COMMUNITY_REQUIRED', 'Abra a Comunidade dos Criadores para revisar estas políticas.')
}
function validated<T>(
  result: GatewayResponse,
  schema: BoundarySchema<T>,
  matches: (value: T) => boolean = () => true,
) {
  if (result.status >= 400) return privateResponse(forwardUpstream(result))
  if (result.status >= 200 && result.status < 300) {
    const parsed = schema.safeParse(result.body)
    if (parsed.success && matches(parsed.data))
      return privateResponse(NextResponse.json(parsed.data, { status: result.status }))
  }
  return error('UPSTREAM_ERROR', 'Não conseguimos confirmar a política de responsabilidade.', 502)
}
async function body(
  request: Request,
): Promise<{ ok: true; value: unknown } | { ok: false; response: NextResponse }> {
  try {
    return { ok: true, value: await readJsonBodyWithLimit(request, 32 * 1024, request.signal) }
  } catch (cause) {
    request.signal.throwIfAborted()
    return {
      ok: false,
      response:
        cause instanceof RequestBodyTooLargeError
          ? error('PAYLOAD_TOO_LARGE', 'O texto ultrapassa o tamanho permitido.', 413)
          : invalid(),
    }
  }
}
export async function listGuardianshipPolicies(request: Request) {
  const denied = scope(request)
  if (denied) return denied
  const params = new URL(request.url).searchParams
  for (const key of params.keys())
    if (!['audience', 'limit', 'after', 'state'].includes(key) || params.getAll(key).length !== 1)
      return invalid()
  const rawLimit = params.get('limit')
  if (rawLimit !== null && !/^\d+$/.test(rawLimit)) return invalid()
  const filter = GuardianshipPolicyFilterSchema.safeParse({
    limit: rawLimit === null ? 25 : Number(rawLimit),
    after: params.get('after'),
    ...(params.has('state') ? { state: params.get('state') } : {}),
  })
  if (!filter.success) return invalid()
  return validated(
    await policies.listGuardianshipPolicies(filter.data, request.signal),
    GuardianshipPolicyPageSchema,
    (page) =>
      page.policies.length <= filter.data.limit &&
      page.policies.every((document) => !filter.data.state || document.state === filter.data.state),
  )
}
export async function createGuardianshipPolicy(request: Request) {
  const denied = scope(request)
  if (denied) return denied
  const input = await body(request)
  if (!input.ok) return input.response
  const parsed = CreateGuardianshipPolicyCommandSchema.safeParse(input.value)
  if (!parsed.success) return invalid()
  const command = parsed.data
  return validated(
    await policies.createGuardianshipPolicy(command, request.signal),
    GuardianshipPolicyDocumentSchema,
    (document) =>
      document.id === command.requestId &&
      canonicalGuardianshipPolicy(document) === canonicalGuardianshipPolicy(command),
  )
}
export async function reviewGuardianshipPolicy(request: Request, context: Context) {
  const denied = scope(request)
  if (denied) return denied
  const id = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!id.success) return invalid()
  return validated(
    await policies.reviewGuardianshipPolicy(id.data, request.signal),
    GuardianshipPolicyInspectionSchema,
    (inspection) => inspection.document.id === id.data,
  )
}
export async function publishGuardianshipPolicy(request: Request, context: Context) {
  const denied = scope(request)
  if (denied) return denied
  const id = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!id.success) return invalid()
  const input = await body(request)
  if (!input.ok) return input.response
  const parsed = PublishGuardianshipPolicyCommandSchema.safeParse(input.value)
  if (!parsed.success || parsed.data.policyId !== id.data) return invalid()
  const command = parsed.data
  return validated(
    await policies.publishGuardianshipPolicy(command, request.signal),
    GuardianshipPolicyPublicationSchema,
    (receipt) =>
      receipt.policyId === command.policyId &&
      receipt.requestId === command.requestId &&
      receipt.bodySha256 === command.reviewedBodySha256 &&
      receipt.previousPolicyId === command.expectedPublishedPolicyId,
  )
}
export async function withdrawGuardianshipPolicy(request: Request, context: Context) {
  const denied = scope(request)
  if (denied) return denied
  const id = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!id.success) return invalid()
  const input = await body(request)
  if (!input.ok) return input.response
  const parsed = WithdrawGuardianshipPolicyCommandSchema.safeParse(input.value)
  if (!parsed.success || parsed.data.policyId !== id.data) return invalid()
  const command = parsed.data
  return validated(
    await policies.withdrawGuardianshipPolicy(command, request.signal),
    GuardianshipPolicyDocumentSchema,
    (document) =>
      document.id === id.data &&
      document.bodySha256 === command.expectedBodySha256 &&
      document.state === 'withdrawn',
  )
}
