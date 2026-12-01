import {
  type FamilyAccount,
  FamilyAccountSchema,
  type FamilyMemberPermission,
  type FamilyPage,
  type FamilyPageRequest,
  GuardedProfilePageSchema,
  type ProfileGuardian,
  type ProfileGuardianPermission,
  ProfileGuardianPermissionSchema,
  ProfileGuardianSchema,
  type VerifiedActor,
} from '@sistemazero/core/family-identity'
import {
  type GuardianManagementRequest,
  GuardianManagementViewSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { and, asc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { FamilyAccountAggregate } from '../../../domain/family/family-account'
import type {
  FamilyRepository,
  GuardianRevocationCommand,
  GuardianRevocationResult,
  VerifiedParentSession,
} from '../../../domain/ports/family-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { attachLegacyProfileGuardian, ensureLegacyOwnerFamily } from './family-bootstrap'
import { revokeGuardianStudyAccess } from './family-study-revocation'
import { guardianAuthorityMatchesActivation } from './guardian-authority-state'
import {
  readCurrentParentSession,
  readForCurrentParent,
  withCurrentParentCommand,
} from './parent-session-state'
import {
  auditLogs,
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  guardianInvitations,
  profileGuardians,
  profiles,
  users,
} from './schema'

type ReadDb = Pick<Database, 'select'>

function familyView(row: typeof familyAccounts.$inferSelect): FamilyAccount {
  return FamilyAccountSchema.parse({
    id: row.id,
    state: row.state,
    version: row.version,
    principalUserId: row.principalUserId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  })
}

function guardianView(row: typeof profileGuardians.$inferSelect): ProfileGuardian {
  return ProfileGuardianSchema.parse({
    ...row,
    startsAt: row.startsAt.toISOString(),
    endsAt: row.endsAt?.toISOString() ?? null,
    acceptedAt: row.acceptedAt?.toISOString() ?? null,
  })
}

export async function readGuardian(
  db: ReadDb,
  userId: string,
  profileId: string,
  permission: ProfileGuardianPermission,
  now: Date,
  requireReady: boolean,
): Promise<ProfileGuardian | null> {
  return (
    (await readGuardianAuthority(db, userId, profileId, permission, now, requireReady))?.guardian ??
    null
  )
}

/** Carries the earliest authority deadline so a reader can enforce it at response time. */
export async function readGuardianAuthority(
  db: ReadDb,
  userId: string,
  profileId: string,
  permission: ProfileGuardianPermission,
  now: Date,
  requireReady: boolean,
): Promise<{ guardian: ProfileGuardian; validUntil: Date | null } | null> {
  const [row] = await db
    .select({ guardian: profileGuardians, authorityExpiresAt: guardianAuthorities.expiresAt })
    .from(profileGuardians)
    .innerJoin(users, eq(users.id, profileGuardians.userId))
    .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
    .innerJoin(
      guardianAuthorities,
      eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
    )
    .where(
      and(
        eq(profileGuardians.profileId, profileId),
        eq(profileGuardians.userId, userId),
        eq(profileGuardians.state, 'active'),
        activeAccountPredicate(),
        eq(profiles.status, 'active'),
        requireReady ? eq(profiles.admissionState, 'ready') : undefined,
        lte(profileGuardians.startsAt, now),
        or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
        guardianAuthorityMatchesActivation(),
        eq(guardianAuthorities.state, 'confirmed'),
        lte(guardianAuthorities.assessedAt, now),
        or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
        sql`${permission} = any(${profileGuardians.permissions})`,
      ),
    )
    .limit(1)
  if (!row) return null
  const deadlines = [row.guardian.endsAt, row.authorityExpiresAt].filter(
    (date): date is Date => date !== null,
  )
  return {
    guardian: guardianView(row.guardian),
    validUntil: deadlines.length
      ? new Date(Math.min(...deadlines.map((date) => date.getTime())))
      : null,
  }
}

/** Consultas conferem os usuários e as relações atuais, não claims antigas de uma sessão aberta. */
export class DrizzleFamilyRepository implements FamilyRepository {
  constructor(
    private readonly db: Database,
    private readonly newId: () => string,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async readManagement(actor: VerifiedActor, request: GuardianManagementRequest, now: Date) {
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const authority = await readGuardianAuthority(
        tx,
        userId,
        request.profileId,
        'manage_consents',
        now,
        false,
      )
      if (authority?.guardian.role !== 'principal')
        throw new ForbiddenError('A gestão dos responsáveis não está disponível para esta conta.')
      const guardians = await tx
        .select({
          userId: profileGuardians.userId,
          firstName: users.firstName,
          lastName: users.lastName,
          role: profileGuardians.role,
          state: profileGuardians.state,
          permissions: profileGuardians.permissions,
          authorizationVersion: profileGuardians.authorizationVersion,
        })
        .from(profileGuardians)
        .leftJoin(users, eq(users.id, profileGuardians.userId))
        .where(
          and(
            eq(profileGuardians.profileId, request.profileId),
            request.guardiansAfter
              ? gt(profileGuardians.userId, request.guardiansAfter)
              : undefined,
          ),
        )
        .orderBy(asc(profileGuardians.userId))
        .limit(request.limit + 1)
      const invitations = await tx
        .select({
          id: guardianInvitations.id,
          recipientEmail: guardianInvitations.recipientEmail,
          permissions: guardianInvitations.permissions,
          state: guardianInvitations.state,
          expiresAt: guardianInvitations.expiresAt,
          version: guardianInvitations.version,
        })
        .from(guardianInvitations)
        .where(
          and(
            eq(guardianInvitations.profileId, request.profileId),
            request.invitationsAfter
              ? gt(guardianInvitations.id, request.invitationsAfter)
              : undefined,
          ),
        )
        .orderBy(asc(guardianInvitations.id))
        .limit(request.limit + 1)
      // Stored state alone does not establish current access: the evidence, dates
      // and adult fence are checked for all displayed guardians in one query.
      const displayed = guardians.slice(0, request.limit),
        currentGuardians = displayed.length
          ? await tx
              .select({
                userId: profileGuardians.userId,
                endsAt: profileGuardians.endsAt,
                expiresAt: guardianAuthorities.expiresAt,
              })
              .from(profileGuardians)
              .innerJoin(users, eq(users.id, profileGuardians.userId))
              .innerJoin(
                guardianAuthorities,
                eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
              )
              .where(
                and(
                  eq(profileGuardians.profileId, request.profileId),
                  inArray(
                    profileGuardians.userId,
                    displayed.map((guardian) => guardian.userId),
                  ),
                  eq(profileGuardians.state, 'active'),
                  activeAccountPredicate(),
                  lte(profileGuardians.startsAt, now),
                  or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
                  guardianAuthorityMatchesActivation(),
                  eq(guardianAuthorities.state, 'confirmed'),
                  lte(guardianAuthorities.assessedAt, now),
                  or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
                ),
              )
          : [],
        currentIds = new Set(currentGuardians.map((guardian) => guardian.userId))
      const selectedGuardians = guardians
          .slice(0, request.limit)
          .map(({ firstName, lastName, ...guardian }) => ({
            ...guardian,
            current: currentIds.has(guardian.userId),
            label: [firstName, lastName].filter(Boolean).join(' ').trim() || 'Responsável removido',
          })),
        selectedInvitations = invitations.slice(0, request.limit).map((invitation) => ({
          ...invitation,
          state:
            invitation.state === 'pending' && invitation.expiresAt <= now
              ? 'expired'
              : invitation.state,
          expiresAt: invitation.expiresAt.toISOString(),
        }))
      return {
        value: GuardianManagementViewSchema.parse({
          profileId: request.profileId,
          authorizationVersion: authority.guardian.authorizationVersion,
          guardians: selectedGuardians,
          guardiansNextCursor:
            guardians.length > request.limit ? selectedGuardians.at(-1)?.userId : null,
          invitations: selectedInvitations,
          invitationsNextCursor:
            invitations.length > request.limit ? selectedInvitations.at(-1)?.id : null,
        }),
        validUntil: Math.min(
          authority.validUntil?.getTime() ?? Infinity,
          ...currentGuardians.flatMap((guardian) => [
            guardian.endsAt?.getTime() ?? Infinity,
            guardian.expiresAt?.getTime() ?? Infinity,
          ]),
        ),
      }
    })
  }

  async resolveParentSessionActor(
    userId: string,
    sessionId: string,
    now: Date,
  ): Promise<VerifiedParentSession | null> {
    return readCurrentParentSession(this.db, userId, sessionId, now)
  }

  /** O ID é estável por operação; repetir o comando não cria outra família. */
  async createForPrincipal(actor: VerifiedActor, familyId: string): Promise<FamilyAccount | null> {
    const userId = actor.actorId
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${userId}`}, 0))`,
      )
      const [user] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, userId), activeAccountPredicate()))
        .limit(1)
        .for('update')
      if (!user) return null
      return withCurrentParentCommand<FamilyAccount | null>(
        tx,
        userId,
        actor.sessionId,
        this.clock,
        false,
        async ({ now, limitUntil }) => {
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`family:${familyId}`}, 0))`,
          )
          const [existing] = await tx
            .select()
            .from(familyAccounts)
            .where(eq(familyAccounts.id, familyId))
            .limit(1)
            .for('update')
          if (existing) {
            const [member] = await tx
              .select()
              .from(familyMembers)
              .where(and(eq(familyMembers.familyId, familyId), eq(familyMembers.userId, userId)))
              .limit(1)
            if (
              existing.state !== 'active' ||
              existing.principalUserId !== userId ||
              !member ||
              member.startsAt > now ||
              (member.endsAt !== null && member.endsAt <= now) ||
              !member.permissions.includes('manage_family')
            )
              return null
            limitUntil(member.endsAt)
            return familyView(existing)
          }
          const family = FamilyAccountAggregate.create(familyId, userId, now).toSnapshot()
          await tx.insert(familyAccounts).values({
            id: family.id,
            state: family.state,
            principalUserId: userId,
            version: family.version,
            createdAt: now,
            updatedAt: now,
          })
          await tx.insert(familyMembers).values({
            familyId: family.id,
            userId,
            permissions: ['manage_family', 'manage_billing'],
            startsAt: now,
          })
          return family
        },
      )
    })
  }

  async listForUser(actor: VerifiedActor, now: Date, page: FamilyPageRequest): Promise<FamilyPage> {
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const rows = await tx
        .select({ family: familyAccounts, memberEndsAt: familyMembers.endsAt })
        .from(familyMembers)
        .innerJoin(users, eq(users.id, familyMembers.userId))
        .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
        .where(
          and(
            eq(familyMembers.userId, userId),
            page.after ? gt(familyAccounts.id, page.after) : undefined,
            activeAccountPredicate(),
            inArray(familyAccounts.state, ['active', 'recovery_pending']),
            lte(familyMembers.startsAt, now),
            or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
          ),
        )
        .orderBy(asc(familyAccounts.id))
        .limit(page.limit + 1)
      const families = rows.slice(0, page.limit).map(({ family }) => familyView(family))
      const deadlines = rows.flatMap((row) =>
        row.memberEndsAt === null ? [] : [row.memberEndsAt.getTime()],
      )
      return {
        value: {
          families,
          nextCursor: rows.length > page.limit ? (families.at(-1)?.id ?? null) : null,
        },
        validUntil: Math.min(Infinity, ...deadlines),
      }
    })
  }

  /** Guarda atual do perfil, independente da associação administrativa/financeira à família. */
  async listGuardedProfiles(actor: VerifiedActor, now: Date, page: FamilyPageRequest) {
    return readForCurrentParent(this.db, this.clock, actor, now, async (tx, userId) => {
      const rows = await tx
        .select({
          profileId: profiles.id,
          label: profiles.name,
          avatarUrl: profiles.avatarUrl,
          admission: profiles.admissionState,
          custodyKind: profiles.custodyKind,
          guardianEndsAt: profileGuardians.endsAt,
          authorityExpiresAt: guardianAuthorities.expiresAt,
          guardian: {
            role: profileGuardians.role,
            permissions: profileGuardians.permissions,
            authorizationVersion: profileGuardians.authorizationVersion,
          },
        })
        .from(profileGuardians)
        .innerJoin(users, eq(users.id, profileGuardians.userId))
        .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
        .innerJoin(
          guardianAuthorities,
          eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
        )
        .where(
          and(
            eq(profileGuardians.userId, userId),
            activeAccountPredicate(),
            eq(profileGuardians.state, 'active'),
            eq(profiles.status, 'active'),
            inArray(profiles.custodyKind, ['family_account', 'recovery_pending']),
            page.after ? gt(profiles.id, page.after) : undefined,
            lte(profileGuardians.startsAt, now),
            or(isNull(profileGuardians.endsAt), gt(profileGuardians.endsAt, now)),
            guardianAuthorityMatchesActivation(),
            eq(guardianAuthorities.state, 'confirmed'),
            lte(guardianAuthorities.assessedAt, now),
            or(isNull(guardianAuthorities.expiresAt), gt(guardianAuthorities.expiresAt, now)),
          ),
        )
        .orderBy(asc(profiles.id))
        .limit(page.limit + 1)
      const selected = rows
        .slice(0, page.limit)
        .map(({ guardianEndsAt, authorityExpiresAt, ...summary }) => summary)
      return {
        value: GuardedProfilePageSchema.parse({
          profiles: selected,
          nextCursor: rows.length > page.limit ? (selected.at(-1)?.profileId ?? null) : null,
        }),
        validUntil: Math.min(
          ...rows.flatMap((row) => [
            row.guardianEndsAt?.getTime() ?? Number.POSITIVE_INFINITY,
            row.authorityExpiresAt?.getTime() ?? Number.POSITIVE_INFINITY,
          ]),
        ),
      }
    })
  }

  async authorizeMember(
    familyId: string,
    userId: string,
    permission: FamilyMemberPermission,
    now: Date,
  ): Promise<FamilyAccount | null> {
    const [row] = await this.db
      .select({ family: familyAccounts })
      .from(familyMembers)
      .innerJoin(users, eq(users.id, familyMembers.userId))
      .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
      .where(
        and(
          eq(familyMembers.familyId, familyId),
          eq(familyMembers.userId, userId),
          activeAccountPredicate(),
          eq(familyAccounts.state, 'active'),
          lte(familyMembers.startsAt, now),
          or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, now)),
          sql`${permission} = any(${familyMembers.permissions})`,
        ),
      )
      .limit(1)
    return row ? familyView(row.family) : null
  }

  async authorizeGuardian(
    userId: string,
    profileId: string,
    permission: ProfileGuardianPermission,
    now: Date,
    requireReady: boolean,
  ): Promise<ProfileGuardian | null> {
    return readGuardian(
      this.db,
      userId,
      profileId,
      ProfileGuardianPermissionSchema.parse(permission),
      now,
      requireReady,
    )
  }

  /** Ponte para registro produtivo já existente; não associa perfis por nome ou email. */
  async preserveLegacyOwner(
    userId: string,
    profileId: string,
    now: Date,
  ): Promise<FamilyAccount | null> {
    return this.db.transaction(async (tx) => {
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${userId}`}, 0))`,
      )
      const [user] = await tx
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.id, userId), activeAccountPredicate()))
        .limit(1)
        .for('update')
      if (!user) return null
      const [profile] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(and(eq(profiles.id, profileId), eq(profiles.accountUserId, userId)))
        .limit(1)
      if (!profile) return null
      const familyId = await ensureLegacyOwnerFamily(tx, userId, now, this.newId)
      await attachLegacyProfileGuardian(tx, profileId, userId, familyId, now, this.newId)
      const [family] = await tx
        .select()
        .from(familyAccounts)
        .where(eq(familyAccounts.id, familyId))
        .limit(1)
      if (!family) throw new Error('Família não foi persistida na transação.')
      return familyView(family)
    })
  }

  async revokeCompanion(input: GuardianRevocationCommand): Promise<GuardianRevocationResult> {
    return this.db.transaction(async (tx) => {
      const accountIds = [...new Set([input.actorUserId, input.guardianUserId])].sort()
      for (const userId of accountIds)
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`profile:${userId}`}, 0))`,
        )
      await tx
        .select({ id: users.id })
        .from(users)
        .where(inArray(users.id, accountIds))
        .orderBy(asc(users.id))
        .for('update')
      const [profile] = await tx
        .select({ id: profiles.id })
        .from(profiles)
        .where(eq(profiles.id, input.profileId))
        .limit(1)
        .for('update')
      if (!profile) return { outcome: 'not_found' }
      return withCurrentParentCommand<GuardianRevocationResult>(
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
          const [guardian] = await tx
            .select()
            .from(profileGuardians)
            .where(
              and(
                eq(profileGuardians.profileId, input.profileId),
                eq(profileGuardians.userId, input.guardianUserId),
              ),
            )
            .limit(1)
          if (!guardian) return { outcome: 'not_found' }
          if (guardian.role === 'principal') return { outcome: 'principal_requires_transfer' }
          if (guardian.state === 'revoked')
            return { outcome: 'revoked', authorizationVersion: guardian.authorizationVersion }
          if (guardian.authorizationVersion !== input.expectedVersion)
            return { outcome: 'version_conflict' }
          const nextVersion = guardian.authorizationVersion + 1
          await tx
            .update(profileGuardians)
            .set({ state: 'revoked', endsAt: now, authorizationVersion: nextVersion })
            .where(
              and(
                eq(profileGuardians.profileId, input.profileId),
                eq(profileGuardians.userId, input.guardianUserId),
                eq(profileGuardians.authorizationVersion, input.expectedVersion),
              ),
            )
          await revokeGuardianStudyAccess(tx, input.guardianUserId, input.profileId, now)
          await tx.insert(auditLogs).values({
            id: this.newId(),
            actorId: input.actorUserId,
            action: 'auth.guardian.revoked',
            method: 'DELETE',
            path: `/auth/profiles/${input.profileId}/guardians/${input.guardianUserId}`,
            targetId: `${input.profileId}:${input.guardianUserId}`,
            status: 200,
            requestId: input.requestId,
            createdAt: now,
          })
          return { outcome: 'revoked', authorizationVersion: nextVersion }
        },
      )
    })
  }
}
