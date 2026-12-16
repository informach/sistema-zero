import {
  AcceptGuardianInvitationSchema,
  GuardianInvitationTokenSchema,
  IssueGuardianInvitationSchema,
  WithdrawGuardianInvitationSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { Elysia, t } from 'elysia'
import { z } from 'zod'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { GuardianInvitationService } from '../../../application/guardians/guardian-invitation.service'
import { resolveParentGatewaySession } from './parent-session'

/** Own parent session only; the body selects a command, never its actor or authority. */
export function guardianManagementRoutes(deps: {
  guardians: GuardianService
  invitations: GuardianInvitationService
  internalToken: string | undefined
}) {
  const parent = (headers: Record<string, string | undefined>) =>
      resolveParentGatewaySession(headers, {
        service: deps.guardians,
        internalToken: deps.internalToken,
      }),
    id = t.String({ pattern: IDENTITY_UUID_PATTERN })
  return new Elysia({ name: 'guardian-management' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get(
      '/auth/profiles/:id/guardian-management',
      async ({ headers, params, query }) => {
        const { actor } = await parent(headers)
        const view = await deps.guardians.readManagement(actor, { profileId: params.id, ...query })
        // Durante a troca de versões o Família anterior ainda lê um contrato estrito.
        // A versão escolhe apenas a representação, depois de verificar a autoridade.
        if (headers['x-family-view-version'] === '2') return view
        return {
          ...view,
          guardians: view.guardians.map(({ acceptedAt: _acceptedAt, ...guardian }) => guardian),
        }
      },
      {
        params: t.Object({ id }),
        query: t.Object({
          limit: t.Optional(t.Numeric({ minimum: 1, maximum: 100, multipleOf: 1 })),
          guardiansAfter: t.Optional(id),
          invitationsAfter: t.Optional(id),
        }),
      },
    )
    .post(
      '/auth/profile-guardian-invitations',
      async ({ headers, body }) => {
        const { actor, recentAuthentication } = await parent(headers)
        return deps.invitations.issue(actor, body, recentAuthentication)
      },
      { body: IssueGuardianInvitationSchema },
    )
    .post(
      '/auth/profile-guardian-invitations/:invitationId/withdraw',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await parent(headers)
        return deps.invitations.withdraw(
          actor,
          { ...body, invitationId: params.invitationId },
          recentAuthentication,
        )
      },
      {
        params: t.Object({ invitationId: id }),
        body: WithdrawGuardianInvitationSchema.omit({ invitationId: true }),
      },
    )
    .post(
      '/auth/profile-guardian-invitations/preview',
      async ({ headers, body }) => {
        const { actor } = await parent(headers)
        return deps.invitations.preview(actor, body.token)
      },
      { body: z.strictObject({ token: GuardianInvitationTokenSchema }) },
    )
    .post(
      '/auth/profile-guardian-invitations/accept',
      async ({ headers, body }) => {
        const { actor, recentAuthentication } = await parent(headers)
        return deps.invitations.accept(actor, body.token, body.requestId, recentAuthentication)
      },
      { body: AcceptGuardianInvitationSchema },
    )
}
