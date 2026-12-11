import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  type GuardianInvitationPreview,
  GuardianInvitationPreviewSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { and, eq } from 'drizzle-orm'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { GUARDIAN_INVITATION_MAX_DEPTH } from './guardian-authority-state'
import { readForCurrentParent } from './parent-session-state'
import { guardianInvitations, profileGuardians, profiles, users } from './schema'

/** Private recipient preview; no secret, authority evidence or write is returned. */
export function readGuardianInvitationPreview(
  db: Database,
  clock: () => Date,
  actor: VerifiedActor,
  tokenHash: string,
) {
  const now = clock()
  return readForCurrentParent<GuardianInvitationPreview | null>(
    db,
    clock,
    actor,
    now,
    async (tx, userId) => {
      const unavailable = { value: null, validUntil: Infinity },
        [invitation] = await tx
          .select()
          .from(guardianInvitations)
          .where(eq(guardianInvitations.tokenHash, tokenHash)),
        [recipient] = await tx
          .select({ email: users.email })
          .from(users)
          .where(eq(users.id, userId))
      if (
        !invitation ||
        !recipient ||
        recipient.email !== invitation.recipientEmail ||
        (invitation.recipientUserId !== null && invitation.recipientUserId !== userId)
      )
        return unavailable
      const [profile] = await tx
          .select({ id: profiles.id, label: profiles.name, status: profiles.status })
          .from(profiles)
          .where(eq(profiles.id, invitation.profileId)),
        [existing] = await tx
          .select()
          .from(profileGuardians)
          .where(
            and(
              eq(profileGuardians.profileId, invitation.profileId),
              eq(profileGuardians.userId, userId),
            ),
          )
      if (profile?.status !== 'active') return unavailable
      let deadline = Infinity
      switch (invitation.state) {
        case 'accepted': {
          if (invitation.acceptedBy !== userId || existing?.authorityDecisionRef !== invitation.id)
            return unavailable
          const authority = await readGuardianAuthority(
            tx,
            userId,
            profile.id,
            existing.permissions[0] ?? 'read_progress',
            now,
            false,
          )
          if (!authority) return unavailable
          deadline = authority.validUntil?.getTime() ?? Infinity
          break
        }
        case 'pending': {
          if (
            invitation.expiresAt <= now ||
            existing?.state === 'active' ||
            (existing?.authorizationVersion ?? 0) !== invitation.recipientGuardianVersion
          )
            return unavailable
          const authority = await readGuardianAuthority(
            tx,
            invitation.issuedBy,
            profile.id,
            'manage_consents',
            now,
            false,
            GUARDIAN_INVITATION_MAX_DEPTH - 1,
          )
          if (
            authority?.guardian.role !== 'principal' ||
            authority.guardian.authorityDecisionRef !== invitation.issuerAuthorityRef ||
            invitation.permissions.some(
              (permission) => !authority.guardian.permissions.includes(permission),
            )
          )
            return unavailable
          deadline = Math.min(
            invitation.expiresAt.getTime(),
            authority.validUntil?.getTime() ?? Infinity,
          )
          break
        }
        default:
          return unavailable
      }
      const [issuer] = await tx
        .select({ firstName: users.firstName, lastName: users.lastName })
        .from(users)
        .where(eq(users.id, invitation.issuedBy))
      return {
        value: GuardianInvitationPreviewSchema.parse({
          invitationId: invitation.id,
          profileId: profile.id,
          profileLabel: profile.label,
          inviterLabel:
            [issuer?.firstName, issuer?.lastName].filter(Boolean).join(' ').trim() ||
            'Responsável que convidou',
          permissions: invitation.permissions,
          expiresAt: invitation.expiresAt.toISOString(),
          state: invitation.state,
        }),
        validUntil: deadline,
      }
    },
  )
}
