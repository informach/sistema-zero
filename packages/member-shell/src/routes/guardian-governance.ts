import {
  GuardianGovernanceQuerySchema,
  GuardianGovernanceReceiptSchema,
  GuardianGovernanceViewSchema,
  LeaveGuardianshipSchema,
  RequestGuardianRemovalSchema,
  RespondGuardianRemovalSchema,
  WithdrawGuardianRemovalSchema,
} from '@sistemazero/core/family-identity/guardian-governance'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  createGuardianRouteBoundary,
  type GuardianRoutesDependencies,
} from './guardian-route-boundary'
import { privateParentResponse } from './parent-document-session'

type Context = { params: Promise<{ id: string }> }

export function createGuardianGovernanceRoutes(deps: GuardianRoutesDependencies) {
  const { run, checked, body, invalid, unavailable, upstream } = createGuardianRouteBoundary(deps)
  return {
    view: {
      GET: (request: Request, context: Context) =>
        run(request, async () => {
          const url = new URL(request.url)
          if ([...url.searchParams.keys()].some((key) => !['limit', 'after'].includes(key)))
            return invalid()
          const parsed = GuardianGovernanceQuerySchema.safeParse({
            profileId: (await context.params).id,
            after: url.searchParams.get('after'),
            limit: url.searchParams.has('limit')
              ? Number(url.searchParams.get('limit'))
              : undefined,
          })
          if (!parsed.success) return invalid()
          const result = await deps.gateway(
            `/auth/profiles/${parsed.data.profileId}/guardian-governance`,
            {
              signal: request.signal,
              timeoutMs: 15000,
              query: { after: parsed.data.after, limit: parsed.data.limit },
            },
          )
          request.signal.throwIfAborted()
          if (result.status !== 200) return upstream(result)
          const view = GuardianGovernanceViewSchema.safeParse(result.body)
          return view.success && view.data.profileId === parsed.data.profileId
            ? privateParentResponse(view.data)
            : unavailable()
        }),
    },
    request: {
      POST: (request: Request, context: Context) =>
        run(request, async (parent) => {
          const profileId = IdentityUuidSchema.safeParse((await context.params).id)
          const input = RequestGuardianRemovalSchema.omit({ profileId: true }).safeParse(
            await body(request),
          )
          if (!profileId.success || !input.success) return invalid()
          return checked(
            request,
            `/auth/profiles/${profileId.data}/guardian-removals`,
            { method: 'POST', body: input.data },
            GuardianGovernanceReceiptSchema.refine(
              (r) =>
                r.kind === 'removal' &&
                r.changeId === input.data.requestId &&
                r.profileId === profileId.data &&
                r.targetUserId === input.data.targetUserId &&
                r.requestedByUserId === parent.userId,
            ),
            201,
          )
        }),
    },
    respond: {
      POST: (request: Request, context: Context) =>
        run(request, async (parent) => {
          const changeId = IdentityUuidSchema.safeParse((await context.params).id)
          const input = RespondGuardianRemovalSchema.omit({ changeId: true }).safeParse(
            await body(request),
          )
          if (!changeId.success || !input.success) return invalid()
          return checked(
            request,
            `/auth/guardian-removals/${changeId.data}/respond`,
            { method: 'POST', body: input.data },
            GuardianGovernanceReceiptSchema.refine(
              (r) =>
                r.kind !== 'self_leave' &&
                r.changeId === changeId.data &&
                r.targetUserId === parent.userId &&
                r.state === (input.data.decision === 'approve' ? 'approved' : 'declined'),
            ),
          )
        }),
    },
    withdraw: {
      POST: (request: Request, context: Context) =>
        run(request, async (parent) => {
          const changeId = IdentityUuidSchema.safeParse((await context.params).id)
          const input = WithdrawGuardianRemovalSchema.omit({ changeId: true }).safeParse(
            await body(request),
          )
          if (!changeId.success || !input.success) return invalid()
          return checked(
            request,
            `/auth/guardian-removals/${changeId.data}/withdraw`,
            { method: 'POST', body: input.data },
            GuardianGovernanceReceiptSchema.refine(
              (r) =>
                r.kind !== 'self_leave' &&
                r.changeId === changeId.data &&
                r.requestedByUserId === parent.userId &&
                r.state === 'withdrawn',
            ),
          )
        }),
    },
    leave: {
      POST: (request: Request, context: Context) =>
        run(request, async (parent) => {
          const profileId = IdentityUuidSchema.safeParse((await context.params).id)
          const input = LeaveGuardianshipSchema.omit({ profileId: true }).safeParse(
            await body(request),
          )
          if (!profileId.success || !input.success) return invalid()
          return checked(
            request,
            `/auth/profiles/${profileId.data}/guardianship/leave`,
            { method: 'POST', body: input.data },
            GuardianGovernanceReceiptSchema.refine(
              (r) =>
                r.kind === 'self_leave' &&
                r.changeId === input.data.requestId &&
                r.profileId === profileId.data &&
                r.targetUserId === parent.userId &&
                r.requestedByUserId === parent.userId,
            ),
          )
        }),
    },
  }
}
