import type { ProfileGuardian, VerifiedActor } from '@sistemazero/core/family-identity'
import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import type {
  GuardianInvitationAcceptResult,
  GuardianInvitationGroupIssue,
  GuardianInvitationGroupIssueResult,
  GuardianInvitationIssue,
  GuardianInvitationIssueResult,
  GuardianInvitationRepository,
  GuardianInvitationWithdrawalResult,
} from '../../../domain/ports/guardian-invitation-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { readGuardianAuthority } from './family.repository'
import { readGuardianInvitationPreview } from './guardian-invitation-preview'
import { withCurrentParentCommand } from './parent-session-state'
import {
  auditLogs,
  guardianAuthorities,
  guardianInvitationGroups,
  guardianInvitations,
  profileGuardians,
  profiles,
  users,
} from './schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type InvitationRow = typeof guardianInvitations.$inferSelect
type AccountRow = typeof users.$inferSelect
type LimitUntil = (deadline: Date | null) => void
type AcceptedOne = Readonly<{ profileId: string; authorizationVersion: number }>

/** Desfaz a transação inteira do grupo quando uma criança recusa (nada fica pela metade). */
class GroupRefused<T> extends Error {
  constructor(readonly outcome: T) {
    super('guardian invitation group refused')
  }
}

async function refusedAs<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (error instanceof GroupRefused) return error.outcome as T
    throw error
  }
}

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
          )
          if (authority?.guardian.role !== 'principal') return { outcome: 'not_found' }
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
          if (await this.groupRequestUsed(tx, input.actorUserId, input.requestId))
            return { outcome: 'conflict' }
          const issued = await this.issueChild(tx, input, authority.guardian, now, limitUntil)
          if (issued === 'conflict') return { outcome: 'conflict' }
          return { outcome: 'issued', invitationId: input.id, version: 1 }
        },
      )
    })
  }

  /**
   * A régua de emitir o convite de UMA criança, depois da autoridade e do replay conferidos: a
   * mesma para o convite avulso e para cada criança do link de várias.
   */
  private async issueChild(
    tx: Transaction,
    input: Omit<GuardianInvitationIssue, 'actorSessionId'>,
    actor: ProfileGuardian,
    now: Date,
    limitUntil: LimitUntil,
  ): Promise<'issued' | 'conflict'> {
    const [issuer] = await tx
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, input.actorUserId))
    if (!issuer || issuer.email === input.recipientEmail) return 'conflict'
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
      return 'conflict'
    if (input.expiresAt <= now || input.expiresAt.getTime() - now.getTime() > 7 * 86_400_000)
      return 'conflict'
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
        return 'conflict'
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
    return 'issued'
  }

  private async groupRequestUsed(tx: Transaction, issuedBy: string, requestId: string) {
    const [group] = await tx
      .select({ id: guardianInvitationGroups.id })
      .from(guardianInvitationGroups)
      .where(
        and(
          eq(guardianInvitationGroups.issuedBy, issuedBy),
          eq(guardianInvitationGroups.requestId, requestId),
        ),
      )
      .limit(1)
    return group !== undefined
  }

  async issueGroup(
    input: GuardianInvitationGroupIssue,
  ): Promise<GuardianInvitationGroupIssueResult> {
    const profileIds = input.invitations.map((invitation) => invitation.profileId)
    if (profileIds.length < 2 || new Set(profileIds).size !== profileIds.length)
      return { outcome: 'conflict' }
    return refusedAs(() =>
      this.db.transaction(async (tx) => {
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${input.actorUserId}`}, 0))`,
        )
        await tx
          .select({ id: users.id })
          .from(users)
          .where(eq(users.id, input.actorUserId))
          .for('update')
        const locked = await tx
          .select({ id: profiles.id })
          .from(profiles)
          .where(inArray(profiles.id, profileIds))
          .orderBy(asc(profiles.id))
          .for('update')
        if (locked.length !== profileIds.length) return { outcome: 'not_found' }
        return withCurrentParentCommand<GuardianInvitationGroupIssueResult>(
          tx,
          input.actorUserId,
          input.actorSessionId,
          this.clock,
          true,
          async ({ now, limitUntil }) => {
            // A mesma autoridade do convite avulso, criança por criança.
            const actors: ProfileGuardian[] = []
            for (const profileId of profileIds) {
              const authority = await readGuardianAuthority(
                tx,
                input.actorUserId,
                profileId,
                'manage_consents',
                now,
                false,
              )
              if (authority?.guardian.role !== 'principal') return { outcome: 'not_found' }
              limitUntil(authority.validUntil)
              actors.push(authority.guardian)
            }
            const [replay] = await tx
              .select()
              .from(guardianInvitationGroups)
              .where(
                and(
                  eq(guardianInvitationGroups.issuedBy, input.actorUserId),
                  eq(guardianInvitationGroups.requestId, input.requestId),
                ),
              )
              .limit(1)
            if (replay) {
              if (replay.requestHash !== input.requestHash) return { outcome: 'conflict' }
              const rows = await tx
                .select({
                  id: guardianInvitations.id,
                  profileId: guardianInvitations.profileId,
                  version: guardianInvitations.version,
                })
                .from(guardianInvitations)
                .where(inArray(guardianInvitations.id, replay.invitationIds))
              const byId = new Map(rows.map((row) => [row.id, row]))
              const invitations = replay.invitationIds.flatMap((id) => {
                const row = byId.get(id)
                return row
                  ? [{ profileId: row.profileId, invitationId: row.id, version: row.version }]
                  : []
              })
              return invitations.length === replay.invitationIds.length
                ? { outcome: 'replayed', invitations }
                : { outcome: 'conflict' }
            }
            const [single] = await tx
              .select({ id: guardianInvitations.id })
              .from(guardianInvitations)
              .where(
                and(
                  eq(guardianInvitations.issuedBy, input.actorUserId),
                  eq(guardianInvitations.requestId, input.requestId),
                ),
              )
              .limit(1)
            if (single) return { outcome: 'conflict' }
            for (const [index, child] of input.invitations.entries()) {
              const actor = actors[index]
              if (!actor) throw new GroupRefused({ outcome: 'not_found' } as const)
              const issued = await this.issueChild(
                tx,
                {
                  ...child,
                  actorUserId: input.actorUserId,
                  recipientEmail: input.recipientEmail,
                  permissions: input.permissions,
                  expiresAt: input.expiresAt,
                  replaces: null,
                },
                actor,
                now,
                limitUntil,
              )
              if (issued === 'conflict') throw new GroupRefused({ outcome: 'conflict' } as const)
            }
            await tx.insert(guardianInvitationGroups).values({
              id: input.id,
              issuedBy: input.actorUserId,
              recipientEmail: input.recipientEmail,
              invitationIds: input.invitations.map((invitation) => invitation.id),
              tokenHash: input.tokenHash,
              requestId: input.requestId,
              requestHash: input.requestHash,
              expiresAt: input.expiresAt,
              createdAt: now,
            })
            await tx.insert(auditLogs).values({
              id: this.newId(),
              actorId: input.actorUserId,
              action: 'auth.guardian.invitation_group_issued',
              method: 'POST',
              path: '/auth/profile-guardian-invitations',
              targetId: input.id,
              status: 201,
              requestId: input.requestId,
              createdAt: now,
            })
            return {
              outcome: 'issued',
              invitations: input.invitations.map((invitation) => ({
                profileId: invitation.profileId,
                invitationId: invitation.id,
                version: 1,
              })),
            }
          },
        )
      }),
    )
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
    if (!hint) return this.acceptGroup(input)
    return this.db.transaction(async (tx) => {
      const accounts = await this.lockAccounts(tx, input.actorUserId, hint.issuedBy)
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
          if (!invitation) return { outcome: 'unavailable' }
          const accepted = await this.acceptChild(tx, invitation, accounts, input, now, limitUntil)
          return accepted ? { outcome: 'accepted', ...accepted } : { outcome: 'unavailable' }
        },
      )
    })
  }

  /**
   * O link de várias crianças: cada convite do grupo passa pela MESMA régua do convite avulso,
   * na mesma transação; uma criança recusada desfaz todas. O convite que quem convidou retirou
   * depois (ou trocou por um link novo) fica de fora; sem nenhum restante, o link não vale.
   */
  private async acceptGroup(
    input: Parameters<GuardianInvitationRepository['accept']>[0],
  ): Promise<GuardianInvitationAcceptResult> {
    const [hint] = await this.db
      .select({
        issuedBy: guardianInvitationGroups.issuedBy,
        invitationIds: guardianInvitationGroups.invitationIds,
      })
      .from(guardianInvitationGroups)
      .where(eq(guardianInvitationGroups.tokenHash, input.tokenHash))
      .limit(1)
    if (!hint) return { outcome: 'unavailable' }
    const members = await this.db
      .select({ profileId: guardianInvitations.profileId })
      .from(guardianInvitations)
      .where(inArray(guardianInvitations.id, hint.invitationIds))
    const profileIds = [...new Set(members.map((member) => member.profileId))].sort()
    if (profileIds.length === 0) return { outcome: 'unavailable' }
    const unavailable = { outcome: 'unavailable' } as const
    return refusedAs(() =>
      this.db.transaction(async (tx) => {
        const accounts = await this.lockAccounts(tx, input.actorUserId, hint.issuedBy)
        const locked = await tx
          .select({ id: profiles.id })
          .from(profiles)
          .where(inArray(profiles.id, profileIds))
          .orderBy(asc(profiles.id))
          .for('update')
        if (locked.length !== profileIds.length) return unavailable
        return withCurrentParentCommand<GuardianInvitationAcceptResult>(
          tx,
          input.actorUserId,
          input.actorSessionId,
          this.clock,
          true,
          async ({ now, limitUntil }) => {
            const [group] = await tx
              .select()
              .from(guardianInvitationGroups)
              .where(eq(guardianInvitationGroups.tokenHash, input.tokenHash))
              .limit(1)
            if (!group || group.issuedBy !== hint.issuedBy) return unavailable
            const rows = await tx
              .select()
              .from(guardianInvitations)
              .where(inArray(guardianInvitations.id, group.invitationIds))
            const byId = new Map(rows.map((row) => [row.id, row]))
            const invitations = group.invitationIds.flatMap((id) => {
              const row = byId.get(id)
              return row && row.state !== 'withdrawn' ? [row] : []
            })
            if (invitations.length === 0) return unavailable
            const accepted: AcceptedOne[] = []
            for (const invitation of invitations) {
              if (!profileIds.includes(invitation.profileId)) throw new GroupRefused(unavailable)
              const one = await this.acceptChild(tx, invitation, accounts, input, now, limitUntil)
              if (!one) throw new GroupRefused(unavailable)
              accepted.push(one)
            }
            const [first] = accepted
            if (!first) return unavailable
            return { outcome: 'accepted', ...first, profiles: accepted }
          },
        )
      }),
    )
  }

  private async lockAccounts(tx: Transaction, actorUserId: string, issuedBy: string) {
    const accountIds = [...new Set([actorUserId, issuedBy])].sort()
    for (const userId of accountIds)
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${userId}`}, 0))`,
      )
    return tx
      .select()
      .from(users)
      .where(and(inArray(users.id, accountIds), activeAccountPredicate()))
      .orderBy(asc(users.id))
      .for('update')
  }

  /**
   * A régua de aceite do convite de UMA criança (já relido sob lock): o convite avulso e cada
   * criança do link de várias. `null` = indisponível, sem nada gravado por esta criança.
   */
  private async acceptChild(
    tx: Transaction,
    invitation: InvitationRow,
    accounts: readonly AccountRow[],
    input: Parameters<GuardianInvitationRepository['accept']>[0],
    now: Date,
    limitUntil: LimitUntil,
  ): Promise<AcceptedOne | null> {
    const recipient = accounts.find((account) => account.id === input.actorUserId)
    if (recipient?.status !== 'active' || recipient.email !== invitation.recipientEmail) return null
    if (invitation.recipientUserId !== null && invitation.recipientUserId !== input.actorUserId)
      return null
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
        return null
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
            profileId: invitation.profileId,
            authorizationVersion: current.guardian.authorizationVersion,
          }
        : null
    }
    if (
      invitation.state !== 'pending' ||
      invitation.expiresAt <= now ||
      existing?.state === 'active'
    )
      return null
    if ((existing?.authorizationVersion ?? 0) !== invitation.recipientGuardianVersion) return null
    const issuerAuthority = await readGuardianAuthority(
      tx,
      invitation.issuedBy,
      invitation.profileId,
      'manage_consents',
      now,
      false,
    )
    const issuer = issuerAuthority?.guardian
    if (
      issuer?.role !== 'principal' ||
      issuer.authorityDecisionRef !== invitation.issuerAuthorityRef ||
      invitation.permissions.some((permission) => !issuer.permissions.includes(permission))
    )
      return null
    limitUntil(issuerAuthority?.validUntil ?? null)
    limitUntil(invitation.expiresAt)
    const [authority] = await tx
      .select()
      .from(guardianAuthorities)
      .where(eq(guardianAuthorities.id, issuer.authorityDecisionRef))
      .limit(1)
    if (!authority) return null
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
    return { profileId: invitation.profileId, authorizationVersion }
  }
}
