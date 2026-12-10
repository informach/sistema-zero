import { SessionStepUpCodeReceiptSchema } from '@sistemazero/core/account-session'
import {
  AdultLearnerConsentDecisionSchema,
  ConsentSelectionSchema,
  consentContextKey,
  ParentConsentReviewSchema,
  RecordConsentCommandSchema,
} from '@sistemazero/core/consents'
import {
  AdultLearnerDelegationCommandSchema,
  AdultLearnerDelegationReceiptSchema,
  AdultLearnerOwnershipSchema,
  AdultLearnerPreferencesQuerySchema,
  AdultLearnerPreferencesSchema,
  AdultLearnerRevokeStudyGrantCommandSchema,
  AdultLearnerRevokeStudyGrantReceiptSchema,
  AdultLearnerStudyGrantsPageSchema,
  AdultLearnerStudyGrantsQuerySchema,
  FamilyContinuityClaimCommandSchema,
  FamilyContinuityDirectoryPageSchema,
  FamilyContinuityDirectoryQuerySchema,
  FamilyContinuityInvitationCommandSchema,
  FamilyContinuityInvitationViewSchema,
  FamilyContinuityPreviewSchema,
  FamilyContinuityStudyCodeCommandSchema,
  FamilyContinuityStudyCodeReceiptSchema,
  FamilyContinuityTokenCommandSchema,
  FamilyContinuityWithdrawCommandSchema,
} from '@sistemazero/core/family-continuity'
import {
  documentMatchesParentSession,
  parentSessionOf,
} from '@sistemazero/member-shell/lib/parent-session'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import type { CallOpts, GatewayResponse } from '@sistemazero/member-shell/server/gateway'
import { NextResponse } from 'next/server'
import { z } from 'zod'

type Deps = {
  getSession(): Promise<SessionUser | null>
  gatewayFetch<T = unknown>(
    path: string,
    opts?: Pick<CallOpts, 'method' | 'body'>,
  ): Promise<GatewayResponse<T>>
  clock?: () => number
}
const NO_STORE = { 'cache-control': 'private, no-store' }
const PREFIX = '/auth/family-continuity'
const PASSING_CODES = new Set([
  'VALIDATION_ERROR',
  'INVALID_OTP',
  'PARENT_REAUTH_REQUIRED',
  'UNAUTHORIZED',
  'PROFILE_NOT_FOUND',
  'FAMILY_AUTHORITY_UNAVAILABLE',
  'TOO_MANY_REQUESTS',
  'CONSENT_VERSION_CONFLICT',
  'CONSENT_POLICY_UNAVAILABLE',
  'CONSENT_WITHDRAW_REQUIRED',
  'CONSENT_IDEMPOTENCY_CONFLICT',
])
function refuse(code: string, status: number, message?: string, retryAfter?: string | null) {
  return NextResponse.json(
    { error: { code, ...(message ? { message } : {}) } },
    {
      status,
      headers: { ...NO_STORE, ...(retryAfter ? { 'retry-after': retryAfter } : {}) },
    },
  )
}
function upstreamRefusal(result: GatewayResponse<unknown>) {
  const error = (result.body as { error?: { code?: unknown; message?: unknown } } | null)?.error
  if (result.status === 429) return refuse('TOO_MANY_REQUESTS', 429, undefined, result.retryAfter)
  if (
    result.status >= 400 &&
    result.status < 500 &&
    typeof error?.code === 'string' &&
    PASSING_CODES.has(error.code)
  )
    return refuse(
      error.code,
      result.status,
      typeof error.message === 'string' ? error.message.slice(0, 300) : undefined,
    )
  if (result.status === 401) return refuse('UNAUTHENTICATED', 401)
  if (result.status === 403) return refuse('OWN_ACCOUNT_REQUIRED', 403)
  return refuse('SERVICE_UNAVAILABLE', 503)
}

function queryOf<T>(req: Request, schema: z.ZodType<T>): T | null {
  const search = new URL(req.url).searchParams
  if ([...search.keys()].some((key) => search.getAll(key).length !== 1)) return null
  const parsed = schema.safeParse(Object.fromEntries(search))
  return parsed.success ? parsed.data : null
}

/** Preparação do BFF: a conta própria é só o portador. Auth decide vínculo e titularidade. */
export function createFamilyContinuityRoutes(deps: Deps) {
  const clock = deps.clock ?? Date.now
  async function run(req: Request, work: (user: SessionUser) => Promise<Response>) {
    try {
      const user = await deps.getSession()
      if (!user) return refuse('UNAUTHENTICATED', 401)
      const carrier = parentSessionOf(user)
      if (!carrier) return refuse('OWN_ACCOUNT_REQUIRED', 403)
      if (!documentMatchesParentSession(req, carrier)) return refuse('SESSION_CHANGED', 409)
      return await work(user)
    } catch {
      return refuse('SERVICE_UNAVAILABLE', 503)
    }
  }
  function command<B, R>(
    path: string,
    method: 'POST' | 'PUT',
    input: z.ZodType<B>,
    output: z.ZodType<R>,
    matches: (value: R, body: B, user: SessionUser) => boolean = () => true,
  ) {
    return (req: Request) =>
      run(req, async (user) => {
        const body = input.safeParse(await req.json().catch(() => null))
        if (!body.success) return refuse('INVALID_INPUT', 400)
        const result = await deps.gatewayFetch(`${PREFIX}${path}`, { method, body: body.data })
        if (result.status !== 200) return upstreamRefusal(result)
        const parsed = output.safeParse(result.body)
        if (!parsed.success || !matches(parsed.data, body.data, user))
          return refuse('SERVICE_UNAVAILABLE', 502)
        return NextResponse.json(parsed.data, { headers: NO_STORE })
      })
  }
  return {
    consentReview: {
      POST: command(
        '/consents/review',
        'POST',
        ConsentSelectionSchema,
        ParentConsentReviewSchema,
        (value, body) =>
          value.selection.profileId === body.profileId &&
          value.selection.purpose === body.purpose &&
          consentContextKey(value.selection.context) === consentContextKey(body.context),
      ),
    },
    consents: {
      POST: command(
        '/consents',
        'POST',
        RecordConsentCommandSchema,
        AdultLearnerConsentDecisionSchema,
        (value, body, user) =>
          value.userId === user.id &&
          value.profileId === body.profileId &&
          value.purpose === body.purpose &&
          consentContextKey(value.context) === consentContextKey(body.context) &&
          value.policyId === body.policyId &&
          value.decision === body.decision &&
          value.sequence === body.expectedSequence + 1 &&
          value.replacesDecisionId === body.replacesDecisionId,
      ),
    },
    studyGrants: {
      GET: (req: Request) =>
        run(req, async () => {
          const query = queryOf(req, AdultLearnerStudyGrantsQuerySchema)
          if (!query) return refuse('INVALID_INPUT', 400)
          const cursor = query.cursor
          const params = new URLSearchParams({ limit: String(query.limit) })
          if (query.cursor) params.set('cursor', query.cursor)
          const result = await deps.gatewayFetch(
            `${PREFIX}/profiles/${query.profileId}/study-grants?${params}`,
          )
          if (result.status !== 200) return upstreamRefusal(result)
          const parsed = AdultLearnerStudyGrantsPageSchema.safeParse(result.body)
          const at = clock()
          if (
            !parsed.success ||
            parsed.data.profileId !== query.profileId ||
            Date.parse(parsed.data.checkedAt) > at ||
            Date.parse(parsed.data.validUntil) <= at ||
            parsed.data.grants.length > query.limit ||
            (cursor && parsed.data.grants.some((grant) => grant.id <= cursor))
          )
            return refuse('SERVICE_UNAVAILABLE', 503)
          return NextResponse.json(parsed.data, { headers: NO_STORE })
        }),
      DELETE: (req: Request) =>
        run(req, async () => {
          const command = AdultLearnerRevokeStudyGrantCommandSchema.safeParse(
            await req.json().catch(() => null),
          )
          if (!command.success) return refuse('INVALID_INPUT', 400)
          const result = await deps.gatewayFetch(
            `${PREFIX}/profiles/${command.data.profileId}/study-grants/${command.data.grantId}`,
            { method: 'DELETE' },
          )
          if (result.status !== 200) return upstreamRefusal(result)
          const parsed = AdultLearnerRevokeStudyGrantReceiptSchema.safeParse(result.body)
          if (
            !parsed.success ||
            parsed.data.profileId !== command.data.profileId ||
            parsed.data.grantId !== command.data.grantId
          )
            return refuse('SERVICE_UNAVAILABLE', 502)
          return NextResponse.json(parsed.data, { headers: NO_STORE })
        }),
    },
    preferences: {
      GET: (req: Request) =>
        run(req, async (user) => {
          const query = queryOf(req, AdultLearnerPreferencesQuerySchema)
          if (!query) return refuse('INVALID_INPUT', 400)
          const params = new URLSearchParams({ limit: String(query.limit) })
          if (query.cursor) params.set('cursor', query.cursor)
          const result = await deps.gatewayFetch(
            `${PREFIX}/profiles/${query.profileId}/preferences?${params}`,
          )
          if (result.status !== 200) return upstreamRefusal(result)
          const parsed = AdultLearnerPreferencesSchema.safeParse(result.body)
          if (
            !parsed.success ||
            parsed.data.ownership.profileId !== query.profileId ||
            parsed.data.ownership.userId !== user.id ||
            Date.parse(parsed.data.checkedAt) > clock() ||
            Date.parse(parsed.data.validUntil) <= clock()
          )
            return refuse('SERVICE_UNAVAILABLE', 503)
          return NextResponse.json(parsed.data, { headers: NO_STORE })
        }),
    },
    code: {
      POST: (req: Request) =>
        run(req, async () => {
          const body = z.strictObject({}).safeParse(await req.json().catch(() => null))
          if (!body.success) return refuse('INVALID_INPUT', 400)
          const result = await deps.gatewayFetch('/auth/session/step-up/request', {
            method: 'POST',
          })
          if (result.status !== 200 && result.status !== 201) return upstreamRefusal(result)
          const sent = SessionStepUpCodeReceiptSchema.safeParse(result.body)
          if (!sent.success) return refuse('SERVICE_UNAVAILABLE', 502)
          return NextResponse.json({ sent: sent.data.sent }, { headers: NO_STORE })
        }),
    },
    preview: {
      POST: command(
        '/preview',
        'POST',
        FamilyContinuityTokenCommandSchema,
        FamilyContinuityPreviewSchema,
        (value, _body, user) =>
          value.state === 'pending'
            ? Date.parse(value.expiresAt) > clock()
            : value.ownership.userId === user.id,
      ),
    },
    own: {
      GET: (req: Request) =>
        run(req, async (user) => {
          const result = await deps.gatewayFetch(`${PREFIX}/own`)
          if (result.status !== 200) return upstreamRefusal(result)
          const parsed = z
            .strictObject({ ownership: AdultLearnerOwnershipSchema.nullable() })
            .safeParse(result.body)
          if (
            !parsed.success ||
            (parsed.data.ownership && parsed.data.ownership.userId !== user.id)
          )
            return refuse('SERVICE_UNAVAILABLE', 502)
          return NextResponse.json(parsed.data, { headers: NO_STORE })
        }),
    },
    directory: {
      GET: (req: Request) =>
        run(req, async () => {
          const search = new URL(req.url).searchParams
          if ([...search.keys()].some((key) => search.getAll(key).length !== 1))
            return refuse('INVALID_INPUT', 400)
          const query = FamilyContinuityDirectoryQuerySchema.safeParse(Object.fromEntries(search))
          if (!query.success) return refuse('INVALID_INPUT', 400)
          const params = new URLSearchParams({ limit: String(query.data.limit) })
          if (query.data.cursor) params.set('cursor', query.data.cursor)
          const started = clock()
          const result = await deps.gatewayFetch(`${PREFIX}/directory?${params}`)
          if (result.status !== 200) return upstreamRefusal(result)
          const parsed = FamilyContinuityDirectoryPageSchema.safeParse(result.body)
          const completed = clock()
          if (
            !parsed.success ||
            !Number.isFinite(started) ||
            !Number.isFinite(completed) ||
            completed < started ||
            Date.parse(parsed.data.checkedAt) > completed ||
            Date.parse(parsed.data.validUntil) <= completed
          )
            return refuse('SERVICE_UNAVAILABLE', 503)
          return NextResponse.json(parsed.data, { headers: NO_STORE })
        }),
    },
    invite: {
      POST: command(
        '/invitations',
        'POST',
        FamilyContinuityInvitationCommandSchema,
        FamilyContinuityInvitationViewSchema,
        (value, body) => value.profileId === body.profileId && value.requestId === body.requestId,
      ),
    },
    withdraw: {
      POST: command(
        '/invitations/withdraw',
        'POST',
        FamilyContinuityWithdrawCommandSchema,
        FamilyContinuityInvitationViewSchema,
        (value, body) =>
          value.profileId === body.profileId && value.requestId === body.invitationId,
      ),
    },
    claim: {
      POST: command(
        '/claim',
        'POST',
        FamilyContinuityClaimCommandSchema,
        AdultLearnerOwnershipSchema,
        (value, _body, user) => value.userId === user.id,
      ),
    },
    delegations: {
      PUT: command(
        '/delegations',
        'PUT',
        AdultLearnerDelegationCommandSchema,
        AdultLearnerDelegationReceiptSchema,
        (value, body) =>
          value.version === body.expectedVersion + 1 ||
          (value.version === 0 && body.expectedVersion === 0 && body.permissions.length === 0),
      ),
    },
    studyCode: {
      POST: command(
        '/study-codes',
        'POST',
        FamilyContinuityStudyCodeCommandSchema,
        FamilyContinuityStudyCodeReceiptSchema,
        (value, body) =>
          value.profileId === body.profileId &&
          Date.parse(value.issuedAt) <= clock() &&
          Date.parse(value.codeExpiresAt) > clock(),
      ),
    },
  }
}
