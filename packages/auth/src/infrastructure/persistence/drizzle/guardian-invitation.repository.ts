import type { VerifiedActor } from '@sistemazero/core/family-identity'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import type {
  GuardianInvitationAcceptResult,
  GuardianInvitationIssue,
  GuardianInvitationIssueResult,
  GuardianInvitationRepository,
  GuardianInvitationWithdrawalResult,
} from '../../../domain/ports/guardian-invitation-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { GUARDIAN_INVITATION_MAX_DEPTH } from './guardian-authority-state'
import { readGuardianInvitationPreview } from './guardian-invitation-preview'
import { withCurrentParentCommand } from './parent-session-state'
import {
  auditLogs,
  guardianAuthorities,
  guardianInvitations,
  profileGuardians,
  profiles,
  users,
} from './schema'

/** A entrega do segredo pertence ao caso de uso; esta porta persiste somente seu hash. */
export class DrizzleGuardianInvitationRepository implements GuardianInvitationRepository {
  constructor(
    private readonly db: Database,
    private readonly newId: () => string,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  preview(actor: VerifiedActor, tokenHash: string) {
    return readGuardianInvitationPreview(this.db, this.clock, actor, tokenHash)
  }

  async issue(input: GuardianInvitationIssue): Promise<GuardianInvitationIssueResult> {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${input.actorUserId}`}, 0))`,
      )
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, input.actorUserId))
        .for('update')
      const [profile] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, input.profileId))
        .for('update')
      if (!profile) return { outcome: 'not_found' }
      return withCurrentParentCommand<GuardianInvitationIssueResult>(
        tx,
        input.actorUserId,
        input.actorSessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          const authority = await readGuardianAuthority(
            tx,
            input.actorUserId,
            input.profileId,
            'manage_consents',
            now,
            false,
            GUARDIAN_INVITATION_MAX_DEPTH - 1,
          )
          if (authority?.guardian.role !== 'principal') return { outcome: 'not_found' }
          const actor = authority.guardian
          limitUntil(authority.validUntil)
          const [replay] = await tx
            .select()
            .from(guardianInvitations)
            .where(
              and(
                eq(guardianInvitations.issuedBy, input.actorUserId),
                eq(guardianInvitations.requestId, input.requestId),
              ),
            )
            .limit(1)
          if (replay)
            return replay.requestHash === input.requestHash
              ? { outcome: 'replayed', invitationId: replay.id, version: replay.version }
              : { outcome: 'conflict' }
          const [issuer] = await tx
            .select({ email: users.email })
            .from(users)
            .where(eq(users.id, input.actorUserId))
          if (!issuer || issuer.email === input.recipientEmail) return { outcome: 'conflict' }
          const [recipient] = await tx
            .select({ id: users.id })
            .from(users)
            .where(eq(users.email, input.recipientEmail))
            .limit(1)
          const [recipientGuardian] = recipient
            ? await tx
                .select({ version: profileGuardians.authorizationVersion })
                .from(profileGuardians)
                .where(
                  and(
                    eq(profileGuardians.profileId, input.profileId),
                    eq(profileGuardians.userId, recipient.id),
                  ),
                )
                .limit(1)
            : []
          // Não permite delegar uma permissão que o principal não tem no estado atual.
          if (input.permissions.some((permission) => !actor.permissions.includes(permission)))
            return { outcome: 'conflict' }
          if (input.expiresAt <= now || input.expiresAt.getTime() - now.getTime() > 7 * 86_400_000)
            return { outcome: 'conflict' }
          limitUntil(input.expiresAt)
          let generation = 1
          if (input.replaces) {
            const [previous] = await tx
              .select()
              .from(guardianInvitations)
              .where(
                and(
                  eq(guardianInvitations.id, input.replaces.invitationId),
                  eq(guardianInvitations.issuedBy, input.actorUserId),
                  eq(guardianInvitations.profileId, input.profileId),
                ),
              )
              .limit(1)
            if (
              !previous ||
              previous.version !== input.replaces.expectedVersion ||
              (previous.state !== 'pending' && previous.state !== 'expired')
            )
              return { outcome: 'conflict' }
            generation = previous.generation + 1
            await tx
              .update(guardianInvitations)
              .set({ state: 'withdrawn', version: previous.version + 1 })
              .where(eq(guardianInvitations.id, previous.id))
          }
          await tx.insert(guardianInvitations).values({
            id: input.id,
            profileId: input.profileId,
            issuedBy: input.actorUserId,
            recipientEmail: input.recipientEmail,
            recipientUserId: recipient?.id ?? null,
            recipientGuardianVersion: recipientGuardian?.version ?? 0,
            permissions: [...input.permissions],
            issuerAuthorityRef: actor.authorityDecisionRef,
            tokenHash: input.tokenHash,
            generation,
            state: 'pending',
            expiresAt: input.expiresAt,
            requestId: input.requestId,
            requestHash: input.requestHash,
            createdAt: now,
          })
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: input.actorUserId,
            action: 'auth.guardian.invitation_issued',
            method: 'POST',
            path: '/auth/profile-guardian-invitations',
            targetId: input.id,
            status: 201,
            requestId: input.requestId,
            createdAt: now,
          })
          return { outcome: 'issued', invitationId: input.id, version: 1 }
        },
      )
    })
  }

  async withdraw(
    input: Parameters<GuardianInvitationRepository['withdraw']>[0],
  ): Promise<GuardianInvitationWithdrawalResult> {
    const [hint] = await this.db
      .select({ profileId: guardianInvitations.profileId })
      .from(guardianInvitations)
      .where(
        and(
          eq(guardianInvitations.id, input.invitationId),
          eq(guardianInvitations.issuedBy, input.actorUserId),
        ),
      )
      .limit(1)
    if (!hint) return { outcome: 'not_found' }
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${input.actorUserId}`}, 0))`,
      )
      await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, input.actorUserId))
        .for('update')
      await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, hint.profileId))
        .for('update')
      return withCurrentParentCommand<GuardianInvitationWithdrawalResult>(
        tx,
        input.actorUserId,
        input.actorSessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          const authority = await readGuardianAuthority(
            tx,
            input.actorUserId,
            hint.profileId,
            'manage_consents',
            now,
            false,
          )
          if (authority?.guardian.role !== 'principal') return { outcome: 'not_found' }
          limitUntil(authority.validUntil)
          const [invitation] = await tx
            .select()
            .from(guardianInvitations)
            .where(eq(guardianInvitations.id, input.invitationId))
            .limit(1)
          if (!invitation) return { outcome: 'not_found' }
          if (invitation.state === 'withdrawn')
            return { outcome: 'withdrawn', version: invitation.version }
          if (invitation.state !== 'pending' || invitation.version !== input.expectedVersion)
            return { outcome: 'conflict' }
          const version = invitation.version + 1
          await tx
            .update(guardianInvitations)
            .set({ state: 'withdrawn', version })
            .where(eq(guardianInvitations.id, invitation.id))
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: input.actorUserId,
            action: 'auth.guardian.invitation_withdrawn',
            method: 'POST',
            path: '/auth/profile-guardian-invitations/withdraw',
            targetId: invitation.id,
            status: 200,
            requestId: input.requestId,
            createdAt: now,
          })
          return { outcome: 'withdrawn', version }
        },
      )
    })
  }

  async accept(
    input: Parameters<GuardianInvitationRepository['accept']>[0],
  ): Promise<GuardianInvitationAcceptResult> {
    // Só descobre as chaves dos locks; todas as decisões são relidas sob lock.
    const [hint] = await this.db
      .select({ profileId: guardianInvitations.profileId, issuedBy: guardianInvitations.issuedBy })
      .from(guardianInvitations)
      .where(eq(guardianInvitations.tokenHash, input.tokenHash))
      .limit(1)
    if (!hint) return { outcome: 'unavailable' }
    return this.db.transaction(async (tx) => {
      const accountIds = [...new Set([input.actorUserId, hint.issuedBy])].sort()
      for (const userId of accountIds)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${userId}`}, 0))`,
        )
      const accounts = await tx
        .select()
        .from(users)
        .where(and(inArray(users.id, accountIds), activeAccountPredicate()))
        .orderBy(asc(users.id))
        .for('update')
      const [profile] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, hint.profileId))
        .for('update')
      if (!profile) return { outcome: 'unavailable' }
      return withCurrentParentCommand<GuardianInvitationAcceptResult>(
        tx,
        input.actorUserId,
        input.actorSessionId,
        this.clock,
        true,
        async ({ now, limitUntil }) => {
          const [invitation] = await tx
            .select()
            .from(guardianInvitations)
            .where(eq(guardianInvitations.tokenHash, input.tokenHash))
            .limit(1)
          const recipient = accounts.find((account) => account.id === input.actorUserId)
          if (
            !invitation ||
            !recipient ||
            recipient.status !== 'active' ||
            recipient.email !== invitation.recipientEmail
          )
            return { outcome: 'unavailable' }
          if (
            invitation.recipientUserId !== null &&
            invitation.recipientUserId !== input.actorUserId
          )
            return { outcome: 'unavailable' }
          const [existing] = await tx
            .select()
            .from(profileGuardians)
            .where(
              and(
                eq(profileGuardians.profileId, invitation.profileId),
                eq(profileGuardians.userId, input.actorUserId),
              ),
            )
            .limit(1)
          if (invitation.state === 'accepted') {
            // Replay não recria um vínculo que foi retirado após o primeiro aceite.
            if (
              invitation.acceptedBy !== input.actorUserId ||
              existing?.authorityDecisionRef !== invitation.id
            )
              return { outcome: 'unavailable' }
            const current = await readGuardianAuthority(
              tx,
              input.actorUserId,
              invitation.profileId,
              existing.permissions[0] ?? 'read_progress',
              now,
              false,
            )
            limitUntil(current?.validUntil ?? null)
            return current
              ? {
                  outcome: 'accepted',
                  profileId: invitation.profileId,
                  authorizationVersion: current.guardian.authorizationVersion,
                }
              : { outcome: 'unavailable' }
          }
          if (
            invitation.state !== 'pending' ||
            invitation.expiresAt <= now ||
            existing?.state === 'active'
          )
            return { outcome: 'unavailable' }
          if ((existing?.authorizationVersion ?? 0) !== invitation.recipientGuardianVersion)
            return { outcome: 'unavailable' }
          const issuerAuthority = await readGuardianAuthority(
            tx,
            invitation.issuedBy,
            invitation.profileId,
            'manage_consents',
            now,
            false,
            GUARDIAN_INVITATION_MAX_DEPTH - 1,
          )
          const issuer = issuerAuthority?.guardian
          if (
            issuer?.role !== 'principal' ||
            issuer.authorityDecisionRef !== invitation.issuerAuthorityRef ||
            invitation.permissions.some((permission) => !issuer.permissions.includes(permission))
          )
            return { outcome: 'unavailable' }
          limitUntil(issuerAuthority?.validUntil ?? null)
          limitUntil(invitation.expiresAt)
          const [authority] = await tx
            .select()
            .from(guardianAuthorities)
            .where(eq(guardianAuthorities.id, issuer.authorityDecisionRef))
            .limit(1)
          if (!authority) return { outcome: 'unavailable' }
          // A referência estável da prova de aceite é o ID do convite, nunca seu segredo.
          await tx.insert(guardianAuthorities).values({
            id: invitation.id,
            profileId: invitation.profileId,
            userId: input.actorUserId,
            method: 'invitation_chain',
            purpose: 'profile_guardianship',
            state: 'confirmed',
            policyVersion: 'guardian-invitation-v1',
            evidenceRef: invitation.id,
            parentAuthorityId: issuer.authorityDecisionRef,
            assessedAt: now,
            expiresAt: authority.expiresAt,
          })
          const authorizationVersion = (existing?.authorizationVersion ?? 0) + 1
          await tx
            .insert(profileGuardians)
            .values({
              profileId: invitation.profileId,
              userId: input.actorUserId,
              role: 'companion',
              state: 'active',
              permissions: invitation.permissions,
              authorityDecisionRef: invitation.id,
              activationBasis: 'accepted_invitation',
              acceptedAt: now,
              startsAt: now,
              authorizationVersion,
            })
            .onConflictDoUpdate({
              target: [profileGuardians.profileId, profileGuardians.userId],
              set: {
                role: 'companion',
                state: 'active',
                permissions: invitation.permissions,
                authorityDecisionRef: invitation.id,
                activationBasis: 'accepted_invitation',
                acceptedAt: now,
                startsAt: now,
                endsAt: null,
                authorizationVersion,
              },
            })
          await tx
            .update(guardianInvitations)
            .set({
              state: 'accepted',
              acceptedBy: input.actorUserId,
              acceptedAt: now,
              version: invitation.version + 1,
            })
            .where(eq(guardianInvitations.id, invitation.id))
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: input.actorUserId,
            action: 'auth.guardian.invitation_accepted',
            method: 'POST',
            path: '/auth/profile-guardian-invitations/accept',
            targetId: invitation.id,
            status: 200,
            requestId: input.requestId,
            createdAt: now,
          })
          return { outcome: 'accepted', profileId: invitation.profileId, authorizationVersion }
        },
      )
    })
  }
}
