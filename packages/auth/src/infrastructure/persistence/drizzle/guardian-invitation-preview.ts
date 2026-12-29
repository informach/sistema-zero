import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  type GuardianInvitationPreview,
  GuardianInvitationPreviewSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { and, eq, inArray } from 'drizzle-orm'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { readForCurrentParent } from './parent-session-state'
import {
  guardianInvitationGroups,
  guardianInvitations,
  profileGuardians,
  profiles,
  users,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type InvitationRow = typeof guardianInvitations.$inferSelect
type ChildPreview = Readonly<{
  invitation: InvitationRow
  profileLabel: string
  deadline: number
}>

/**
 * A conferência de UMA criança da prévia (o convite avulso ou cada uma do link de várias):
 * o mesmo destinatário, o perfil ativo e o convite ainda aceitável. Só lê.
 */
async function previewChild(
  tx: Transaction,
  invitation: InvitationRow,
  userId: string,
  recipientEmail: string,
  now: Date,
): Promise<ChildPreview | null> {
  if (
    recipientEmail !== invitation.recipientEmail ||
    (invitation.recipientUserId !== null && invitation.recipientUserId !== userId)
  )
    return null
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
  if (profile?.status !== 'active') return null
  switch (invitation.state) {
    case 'accepted': {
      if (invitation.acceptedBy !== userId || existing?.authorityDecisionRef !== invitation.id)
        return null
      const authority = await readGuardianAuthority(
        tx,
        userId,
        profile.id,
        existing.permissions[0] ?? 'read_progress',
        now,
        false,
      )
      if (!authority) return null
      return {
        invitation,
        profileLabel: profile.label,
        deadline: authority.validUntil?.getTime() ?? Infinity,
      }
    }
    case 'pending': {
      if (
        invitation.expiresAt <= now ||
        existing?.state === 'active' ||
        (existing?.authorizationVersion ?? 0) !== invitation.recipientGuardianVersion
      )
        return null
      const authority = await readGuardianAuthority(
        tx,
        invitation.issuedBy,
        profile.id,
        'manage_consents',
        now,
        false,
      )
      if (
        authority?.guardian.role !== 'principal' ||
        authority.guardian.authorityDecisionRef !== invitation.issuerAuthorityRef ||
        invitation.permissions.some(
          (permission) => !authority.guardian.permissions.includes(permission),
        )
      )
        return null
      return {
        invitation,
        profileLabel: profile.label,
        deadline: Math.min(
          invitation.expiresAt.getTime(),
          authority.validUntil?.getTime() ?? Infinity,
        ),
      }
    }
    default:
      return null
  }
}

/**
 * As crianças do segredo: o convite avulso, ou cada convite ainda não retirado do link de várias
 * (Mesa da família, lote 3, 16/12/2026). `null` = segredo desconhecido.
 */
async function invitationsOf(
  tx: Transaction,
  tokenHash: string,
): Promise<{ group: boolean; invitations: InvitationRow[] } | null> {
  const [invitation] = await tx
    .select()
    .from(guardianInvitations)
    .where(eq(guardianInvitations.tokenHash, tokenHash))
  if (invitation) return { group: false, invitations: [invitation] }
  const [group] = await tx
    .select()
    .from(guardianInvitationGroups)
    .where(eq(guardianInvitationGroups.tokenHash, tokenHash))
  if (!group) return null
  const rows = await tx
    .select()
    .from(guardianInvitations)
    .where(inArray(guardianInvitations.id, group.invitationIds))
  const byId = new Map(rows.map((row) => [row.id, row]))
  return {
    group: true,
    invitations: group.invitationIds.flatMap((id) => {
      const row = byId.get(id)
      return row && row.state !== 'withdrawn' ? [row] : []
    }),
  }
}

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
        found = await invitationsOf(tx, tokenHash),
        [recipient] = await tx
          .select({ email: users.email })
          .from(users)
          .where(eq(users.id, userId))
      if (!found || found.invitations.length === 0 || !recipient) return unavailable
      const children: ChildPreview[] = []
      for (const invitation of found.invitations) {
        const child = await previewChild(tx, invitation, userId, recipient.email, now)
        // Uma criança que não vale mais derruba o link inteiro, como no aceite.
        if (!child) return unavailable
        children.push(child)
      }
      const [first] = children
      if (!first) return unavailable
      // Um link é aceito todo de uma vez: pendente se alguma criança ainda está pendente.
      const state = children.some((child) => child.invitation.state === 'pending')
        ? 'pending'
        : 'accepted'
      const [issuer] = await tx
        .select({ firstName: users.firstName, lastName: users.lastName })
        .from(users)
        .where(eq(users.id, first.invitation.issuedBy))
      return {
        value: GuardianInvitationPreviewSchema.parse({
          invitationId: first.invitation.id,
          profileId: first.invitation.profileId,
          profileLabel: first.profileLabel,
          inviterLabel:
            [issuer?.firstName, issuer?.lastName].filter(Boolean).join(' ').trim() ||
            'Responsável que convidou',
          permissions: first.invitation.permissions,
          expiresAt: first.invitation.expiresAt.toISOString(),
          state,
          ...(found.group
            ? {
                profiles: children.map((child) => ({
                  invitationId: child.invitation.id,
                  profileId: child.invitation.profileId,
                  profileLabel: child.profileLabel,
                  permissions: child.invitation.permissions,
                })),
              }
            : {}),
        }),
        validUntil: Math.min(...children.map((child) => child.deadline)),
      }
    },
  )
}
