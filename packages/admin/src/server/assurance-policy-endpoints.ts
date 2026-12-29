import 'server-only'
import {
  AgeAssessmentReviewSchema,
  AgeQualificationSelectionSchema,
  AssurancePolicyDocumentSchema,
  AssurancePolicyFilterSchema,
  AssurancePolicyInspectionSchema,
  AssurancePolicyPageSchema,
  AssurancePolicyPublicationReceiptSchema,
  CreateAssurancePolicyCommandSchema,
  PublishAssurancePolicyCommandSchema,
  RecordAgeAssessmentCommandSchema,
  RevokeAgeAssessmentCommandSchema,
  WithdrawAssurancePolicyCommandSchema,
} from '@sistemazero/core/assurance'
import { AgeAssuranceDecisionSchema } from '@sistemazero/core/family-identity'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import * as assessments from './age-assessments'
import * as policies from './assurance-policies'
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
function invalid() {
  return error('VALIDATION_ERROR', 'Revise os dados da verificação de idade.')
}
function scope(request: Request) {
  const values = new URL(request.url).searchParams.getAll('audience')
  if (values.length !== 1 || values[0] !== 'kids')
    return error(
      'COMMUNITY_REQUIRED',
      'Abra a Comunidade dos Criadores para revisar as regras de idade.',
    )
  return null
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
  return error('UPSTREAM_ERROR', 'Não conseguimos confirmar a verificação de idade.', 502)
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
          ? error('PAYLOAD_TOO_LARGE', 'As regras ultrapassam o tamanho permitido.', 413)
          : invalid(),
    }
  }
}
export async function listAssurancePolicies(request: Request) {
  const denied = scope(request)
  if (denied) return denied
  const params = new URL(request.url).searchParams,
    allowed = new Set(['audience', 'limit', 'after', 'purpose', 'subjectKind', 'state'])
  for (const key of params.keys())
    if (!allowed.has(key) || params.getAll(key).length !== 1) return invalid()
  const limit = params.get('limit')
  if (limit !== null && !/^\d+$/.test(limit)) return invalid()
  const checked = AssurancePolicyFilterSchema.safeParse({
    limit: limit === null ? 25 : Number(limit),
    after: params.get('after'),
    ...(params.has('purpose') ? { purpose: params.get('purpose') } : {}),
    ...(params.has('subjectKind') ? { subjectKind: params.get('subjectKind') } : {}),
    ...(params.has('state') ? { state: params.get('state') } : {}),
  })
  if (!checked.success) return invalid()
  const filter = checked.data
  return validated(
    await policies.listAssurancePolicies(filter, request.signal),
    AssurancePolicyPageSchema,
    (page) =>
      page.policies.length <= filter.limit &&
      page.policies.every(
        (document) =>
          (!filter.purpose || document.purpose === filter.purpose) &&
          (!filter.subjectKind || document.subjectKind === filter.subjectKind) &&
          (!filter.state || document.state === filter.state),
      ),
  )
}
export async function createAssurancePolicy(request: Request) {
  const denied = scope(request)
  if (denied) return denied
  const input = await body(request)
  if (!input.ok) return input.response
  const checked = CreateAssurancePolicyCommandSchema.safeParse(input.value)
  if (!checked.success) return invalid()
  const command = checked.data
  return validated(
    await policies.createAssurancePolicy(command, request.signal),
    AssurancePolicyDocumentSchema,
    (document) =>
      document.id === command.requestId &&
      document.purpose === command.purpose &&
      document.subjectKind === command.subjectKind &&
      document.policyVersion === command.policyVersion &&
      JSON.stringify(document.rules) === JSON.stringify(command.rules),
  )
}
export async function reviewAssurancePolicy(request: Request, context: Context) {
  const denied = scope(request)
  if (denied) return denied
  const id = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!id.success) return invalid()
  return validated(
    await policies.reviewAssurancePolicy(id.data, request.signal),
    AssurancePolicyInspectionSchema,
    (inspection) => inspection.document.id === id.data,
  )
}
export async function publishAssurancePolicy(request: Request, context: Context) {
  const denied = scope(request)
  if (denied) return denied
  const id = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!id.success) return invalid()
  const input = await body(request)
  if (!input.ok) return input.response
  const checked = PublishAssurancePolicyCommandSchema.safeParse(input.value)
  if (!checked.success || checked.data.policyId !== id.data) return invalid()
  const command = checked.data
  return validated(
    await policies.publishAssurancePolicy(command, request.signal),
    AssurancePolicyPublicationReceiptSchema,
    (receipt) =>
      receipt.policyId === command.policyId &&
      receipt.requestId === command.requestId &&
      receipt.bodySha256 === command.reviewedBodySha256 &&
      receipt.previousPolicyId === command.expectedPublishedPolicyId,
  )
}
export async function withdrawAssurancePolicy(request: Request, context: Context) {
  const denied = scope(request)
  if (denied) return denied
  const id = IdentityUuidSchema.safeParse((await context.params).policyId)
  if (!id.success) return invalid()
  const input = await body(request)
  if (!input.ok) return input.response
  const checked = WithdrawAssurancePolicyCommandSchema.safeParse(input.value)
  if (!checked.success || checked.data.policyId !== id.data) return invalid()
  const command = checked.data
  return validated(
    await policies.withdrawAssurancePolicy(command, request.signal),
    AssurancePolicyDocumentSchema,
    (document) =>
      document.id === command.policyId &&
      document.bodySha256 === command.expectedBodySha256 &&
      document.state === 'withdrawn',
  )
}

export async function reviewAgeAssessment(request: Request) {
  const denied = scope(request)
  if (denied) return denied
  const params = new URL(request.url).searchParams
  for (const key of params.keys())
    if (
      !['audience', 'subjectKind', 'subjectId', 'purpose'].includes(key) ||
      params.getAll(key).length !== 1
    )
      return invalid()
  const kind = params.get('subjectKind')
  const selection = AgeQualificationSelectionSchema.safeParse({
    purpose: params.get('purpose'),
    subject:
      kind === 'profile'
        ? { kind, profileId: params.get('subjectId') }
        : { kind, accountId: params.get('subjectId') },
  })
  if (!selection.success) return invalid()
  const { subject, purpose } = selection.data
  return validated(
    await assessments.reviewAgeAssessment(subject, purpose, request.signal),
    AgeAssessmentReviewSchema,
    (result) =>
      result.purpose === purpose && JSON.stringify(result.subject) === JSON.stringify(subject),
  )
}
export async function recordAgeAssessment(request: Request) {
  const denied = scope(request)
  if (denied) return denied
  const input = await body(request)
  if (!input.ok) return input.response
  const parsed = RecordAgeAssessmentCommandSchema.safeParse(input.value)
  if (!parsed.success || parsed.data.outcome === 'declared') return invalid()
  const command = parsed.data
  return validated(
    await assessments.recordAgeAssessment(command, request.signal),
    AgeAssuranceDecisionSchema,
    (result) =>
      JSON.stringify(result.subject) === JSON.stringify(command.subject) &&
      result.methodRef === command.methodRef &&
      result.ageBand === command.ageBand &&
      result.expiresAt === command.expiresAt &&
      result.confidence === (command.outcome === 'verified' ? 'sufficient' : 'insufficient'),
  )
}
export async function revokeAgeAssessment(
  request: Request,
  context: { params: Promise<{ assessmentId: string }> },
) {
  const denied = scope(request)
  if (denied) return denied
  const id = IdentityUuidSchema.safeParse((await context.params).assessmentId)
  if (!id.success) return invalid()
  const input = await body(request)
  if (!input.ok) return input.response
  const parsed = RevokeAgeAssessmentCommandSchema.safeParse(input.value)
  if (!parsed.success || parsed.data.assessmentId !== id.data) return invalid()
  return validated(
    await assessments.revokeAgeAssessment(parsed.data, request.signal),
    AgeAssuranceDecisionSchema,
    (result) => result.id === id.data && result.state === 'revoked',
  )
}
