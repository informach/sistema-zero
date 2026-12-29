import { InstantSchema } from '@sistemazero/core/contracts'
import {
  AcceptFamilyAdultInvitationSchema,
  AdultPublicIdentitiesRequestSchema,
  FamilyExitCommandSchema,
  IssueFamilyAdultInvitationSchema,
  ModerateAdultNicknameSchema,
  PreviewFamilyAdultInvitationSchema,
  ReviewFamilyExitSchema,
  UpdateAdultPublicIdentitySchema,
  WithdrawFamilyAdultInvitationSchema,
} from '@sistemazero/core/family-membership'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IDENTITY_UUID_PATTERN, IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  guardianSessionFromGatewayHeaders,
  SESSION_EXPIRATION_HEADER,
} from '@sistemazero/core/security'
import { Elysia, t } from 'elysia'
import type { FamilyMembershipService } from '../../../application/family/family-membership.service'
import type { GuardianService } from '../../../application/guardians/guardian.service'
import type { UserRole } from '../../../domain/user/user.role'
import { resolveGatewayActor } from '../auth'
import { requireInternalToken } from '../internal-auth'
import { resolveParentGatewaySession } from './parent-session'

const id = t.String({ pattern: IDENTITY_UUID_PATTERN })
/** Moderação e análise de saída: equipe com papel de escrita no painel. */
const STAFF_WRITE_ROLES: readonly UserRole[] = ['superadmin', 'admin']

/**
 * Pertença adulta à família, apelido público e saídas (proposta Família). A sessão é a do adulto
 * (adulta do Kids ou regular própria); o corpo escolhe o comando, nunca o ator nem a autoridade.
 */
export function familyMembershipRoutes(deps: {
  membership: FamilyMembershipService
  guardians: GuardianService
  internalToken: string | undefined
}) {
  const adult = (headers: Record<string, string | undefined>) =>
    resolveParentGatewaySession(headers, {
      service: deps.guardians,
      internalToken: deps.internalToken,
    })
  const staff = (headers: Record<string, string | undefined>) => {
    requireInternalToken(headers, deps.internalToken)
    const actor = resolveGatewayActor(headers)
    if (!actor) throw new UnauthorizedError('Identidade do gateway ausente')
    if (!STAFF_WRITE_ROLES.includes(actor.role) || actor.status !== 'active')
      throw new ForbiddenError('Sem permissão para esta operação')
    const session = guardianSessionFromGatewayHeaders(headers)
    const userId = IdentityUuidSchema.safeParse(actor.id)
    const expiresAt = InstantSchema.safeParse(headers[SESSION_EXPIRATION_HEADER])
    if (
      headers['x-auth-impersonation-mode'] !== undefined ||
      session?.carrier !== 'regular' ||
      !userId.success ||
      !expiresAt.success
    )
      throw new UnauthorizedError('Use a sua sessão regular da equipe.')
    return { userId: userId.data, sessionId: session.sessionId, sessionExpiresAt: expiresAt.data }
  }
  return new Elysia({ name: 'family-membership' })
    .onRequest(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/auth/me/public-identity', async ({ headers }) => {
      const { actor } = await adult(headers)
      return deps.membership.readPublicIdentity(actor)
    })
    .put(
      '/auth/me/public-identity',
      async ({ headers, body }) => {
        const { actor } = await adult(headers)
        return deps.membership.savePublicIdentity(actor, body)
      },
      { body: UpdateAdultPublicIdentitySchema },
    )
    .get(
      '/auth/families/:familyId/membership',
      async ({ headers, params }) => {
        const { actor } = await adult(headers)
        return deps.membership.readMembership(actor, params.familyId)
      },
      { params: t.Object({ familyId: id }) },
    )
    .post(
      '/auth/families/:familyId/adult-invitations',
      async ({ headers, params, body, set }) => {
        const { actor, recentAuthentication } = await adult(headers)
        const result = await deps.membership.issueInvitation(
          actor,
          params.familyId,
          body,
          recentAuthentication,
        )
        set.status = 201
        return result
      },
      { params: t.Object({ familyId: id }), body: IssueFamilyAdultInvitationSchema },
    )
    .post(
      '/auth/families/:familyId/adult-invitations/:invitationId/withdraw',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await adult(headers)
        return deps.membership.withdrawInvitation(
          actor,
          params.familyId,
          params.invitationId,
          body,
          recentAuthentication,
        )
      },
      {
        params: t.Object({ familyId: id, invitationId: id }),
        body: WithdrawFamilyAdultInvitationSchema,
      },
    )
    .post(
      '/auth/family-adult-invitations/preview',
      async ({ headers, body }) => {
        const { actor } = await adult(headers)
        return deps.membership.previewInvitation(actor, body.token)
      },
      { body: PreviewFamilyAdultInvitationSchema },
    )
    .post(
      '/auth/family-adult-invitations/accept',
      async ({ headers, body }) => {
        const { actor, recentAuthentication } = await adult(headers)
        return deps.membership.acceptInvitation(actor, body, recentAuthentication)
      },
      { body: AcceptFamilyAdultInvitationSchema },
    )
    .post(
      '/auth/families/:familyId/membership/leave',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await adult(headers)
        return deps.membership.leave(actor, params.familyId, body, recentAuthentication)
      },
      { params: t.Object({ familyId: id }), body: FamilyExitCommandSchema },
    )
    .delete(
      '/auth/families/:familyId/adults/:userId',
      async ({ headers, params, body }) => {
        const { actor, recentAuthentication } = await adult(headers)
        return deps.membership.removeAdult(
          actor,
          params.familyId,
          params.userId,
          body,
          recentAuthentication,
        )
      },
      { params: t.Object({ familyId: id, userId: id }), body: FamilyExitCommandSchema },
    )
    .post(
      '/auth/admin/families/:familyId/exits/:exitId/review',
      ({ headers, params, body }) => {
        const actor = staff(headers)
        return deps.membership.reviewExit(actor, params.familyId, params.exitId, body)
      },
      { params: t.Object({ familyId: id, exitId: id }), body: ReviewFamilyExitSchema },
    )
    .post(
      '/auth/admin/adult-public-identities/:userId/nickname-moderation',
      ({ headers, params, body }) => {
        const actor = staff(headers)
        return deps.membership.moderateNickname(actor, params.userId, body)
      },
      { params: t.Object({ userId: id }), body: ModerateAdultNicknameSchema },
    )
    .post(
      '/auth/internal/adult-public-identities',
      ({ headers, body }) => {
        requireInternalToken(headers, deps.internalToken)
        return deps.membership.listPublicIdentities(body)
      },
      { body: AdultPublicIdentitiesRequestSchema },
    )
}
