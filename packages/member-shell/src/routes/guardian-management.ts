import { VersionSchema } from '@sistemazero/core/contracts'
import { GuardedProfilePageSchema } from '@sistemazero/core/family-identity'
import {
  GuardianGovernanceReceiptSchema,
  RequestGuardianPermissionsSchema,
} from '@sistemazero/core/family-identity/guardian-governance'
import {
  AcceptGuardianInvitationSchema,
  GuardianInvitationIssuedSchema,
  GuardianInvitationPreviewSchema,
  GuardianInvitationTokenSchema,
  GuardianManagementRequestSchema,
  GuardianManagementViewSchema,
  IssueGuardianInvitationSchema,
  UpdateGuardianPermissionsSchema,
  WithdrawGuardianInvitationSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import {
  createGuardianRouteBoundary,
  type GuardianRoutesDependencies,
} from './guardian-route-boundary'
import { privateParentResponse as response } from './parent-document-session'

type Context = { params: Promise<{ id: string }> }
const VersionReceipt = z.strictObject({ version: VersionSchema }),
  AcceptReceipt = z.strictObject({
    profileId: IdentityUuidSchema,
    authorizationVersion: VersionSchema,
  }),
  RevokeBody = z.strictObject({ expectedVersion: VersionSchema, requestId: IdentityUuidSchema }),
  PreviewBody = z.strictObject({ token: GuardianInvitationTokenSchema }),
  PermissionChangeBody = RequestGuardianPermissionsSchema.omit({ profileId: true })

/** Every command is sent through the current JWT; browser identity fields are never forwarded. */
export function createGuardianManagementRoutes(deps: GuardianRoutesDependencies) {
  const { run, checked, body, invalid, unavailable, upstream, agreementRequired } =
    createGuardianRouteBoundary(deps)
  return {
    management: {
      GET: (request: Request, context: Context) =>
        run(request, async () => {
          const url = new URL(request.url)
          if (
            [...url.searchParams.keys()].some(
              (key) => !['limit', 'guardiansAfter', 'invitationsAfter'].includes(key),
            )
          )
            return invalid()
          const parsed = GuardianManagementRequestSchema.safeParse({
            profileId: (await context.params).id,
            limit: url.searchParams.has('limit')
              ? Number(url.searchParams.get('limit'))
              : undefined,
            guardiansAfter: url.searchParams.get('guardiansAfter'),
            invitationsAfter: url.searchParams.get('invitationsAfter'),
          })
          if (!parsed.success) return invalid()
          const input = parsed.data
          const result = await deps.gateway(
            `/auth/profiles/${input.profileId}/guardian-management`,
            {
              signal: request.signal,
              timeoutMs: 15000,
              query: {
                limit: input.limit,
                guardiansAfter: input.guardiansAfter,
                invitationsAfter: input.invitationsAfter,
              },
            },
          )
          request.signal.throwIfAborted()
          if (result.status !== 200) return upstream(result)
          const view = GuardianManagementViewSchema.safeParse(result.body)
          return view.success && view.data.profileId === input.profileId
            ? response(view.data)
            : unavailable()
        }),
    },
    issue: {
      POST: (request: Request) =>
        run(request, async () => {
          const parsed = IssueGuardianInvitationSchema.safeParse(await body(request))
          return parsed.success
            ? checked(
                request,
                '/auth/profile-guardian-invitations',
                { method: 'POST', body: parsed.data },
                GuardianInvitationIssuedSchema,
              )
            : invalid()
        }),
    },
    withdraw: {
      POST: (request: Request, context: Context) =>
        run(request, async () => {
          const input = WithdrawGuardianInvitationSchema.omit({ invitationId: true }).safeParse(
              await body(request),
            ),
            id = IdentityUuidSchema.safeParse((await context.params).id)
          return input.success && id.success
            ? checked(
                request,
                `/auth/profile-guardian-invitations/${id.data}/withdraw`,
                { method: 'POST', body: input.data },
                VersionReceipt,
              )
            : invalid()
        }),
    },
    preview: {
      POST: (request: Request) =>
        run(request, async () => {
          const parsed = PreviewBody.safeParse(await body(request))
          return parsed.success
            ? checked(
                request,
                '/auth/profile-guardian-invitations/preview',
                { method: 'POST', body: parsed.data },
                GuardianInvitationPreviewSchema,
              )
            : invalid()
        }),
    },
    accept: {
      POST: (request: Request) =>
        run(request, async () => {
          const parsed = AcceptGuardianInvitationSchema.safeParse(await body(request))
          return parsed.success
            ? checked(
                request,
                '/auth/profile-guardian-invitations/accept',
                { method: 'POST', body: parsed.data },
                AcceptReceipt,
              )
            : invalid()
        }),
    },
    permissionChange: {
      POST: (request: Request, context: Context) =>
        run(request, async (parent) => {
          const profile = IdentityUuidSchema.safeParse((await context.params).id),
            input = PermissionChangeBody.safeParse(await body(request))
          return profile.success && input.success
            ? checked(
                request,
                `/auth/profiles/${profile.data}/guardian-permission-changes`,
                { method: 'POST', body: input.data },
                GuardianGovernanceReceiptSchema.refine(
                  (r) =>
                    r.kind === 'permissions' &&
                    r.changeId === input.data.requestId &&
                    r.profileId === profile.data &&
                    r.targetUserId === input.data.guardianUserId &&
                    r.requestedByUserId === parent.userId &&
                    [...(r.permissions ?? [])].sort().join(',') ===
                      [...input.data.permissions].sort().join(','),
                ),
              )
            : invalid()
        }),
    },
    revoke: {
      PATCH: (
        request: Request,
        context: { params: Promise<{ id: string; guardianUserId: string }> },
      ) =>
        run(request, async () => {
          const params = z
              .strictObject({ id: IdentityUuidSchema, guardianUserId: IdentityUuidSchema })
              .safeParse(await context.params),
            input = UpdateGuardianPermissionsSchema.safeParse(await body(request))
          return params.success && input.success ? agreementRequired() : invalid()
        }),
      DELETE: (
        request: Request,
        context: { params: Promise<{ id: string; guardianUserId: string }> },
      ) =>
        run(request, async () => {
          const params = z
              .strictObject({ id: IdentityUuidSchema, guardianUserId: IdentityUuidSchema })
              .safeParse(await context.params),
            input = RevokeBody.safeParse(await body(request))
          return params.success && input.success ? agreementRequired() : invalid()
        }),
    },
    profiles: {
      GET: (request: Request) =>
        run(request, async () => {
          const url = new URL(request.url)
          if ([...url.searchParams.keys()].some((key) => !['limit', 'after'].includes(key)))
            return invalid()
          const page = z
            .strictObject({
              limit: z.number().int().min(1).max(100),
              after: IdentityUuidSchema.nullable(),
            })
            .safeParse({
              limit: url.searchParams.has('limit') ? Number(url.searchParams.get('limit')) : 25,
              after: url.searchParams.get('after'),
            })
          return page.success
            ? checked(
                request,
                '/auth/parents/guarded-profiles',
                { query: page.data },
                GuardedProfilePageSchema,
              )
            : invalid()
        }),
    },
  }
}
