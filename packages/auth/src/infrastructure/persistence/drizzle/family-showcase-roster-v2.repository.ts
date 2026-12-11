import {
  canonicalFamilyShowcaseRosterV2,
  FAMILY_SHOWCASE_ROSTER_ADULTS_MAX,
  FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX,
  FAMILY_SHOWCASE_ROSTER_FAMILIES_MAX,
  type FamilyShowcaseRosterV2,
  type FamilyShowcaseRosterV2Request,
  FamilyShowcaseRosterV2RequestSchema,
  FamilyShowcaseRosterV2Schema,
} from '@sistemazero/core/family-membership'
import type { HubSubjectSnapshot } from '@sistemazero/core/hub-moderation-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, gt, inArray, isNull, lte, or, sql } from 'drizzle-orm'
import { OwnRegularSessionUnavailableError } from '../../../domain/account-session/errors'
import type { FamilyShowcaseRosterV2Repository } from '../../../domain/ports/family-showcase-roster-v2.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { guardedProfileDirectoryPredicate } from './guarded-profile-directory'
import { guardianParentalAgeDeadline } from './guardian-age-state'
import { guardianAuthorityDeadline } from './guardian-authority-state'
import { legacyProfileReadPredicate } from './legacy-profile-read'
import { ownedProfilePredicate, requireProfileOwner } from './owned-profile'
import { readCurrentRegularSession } from './regular-session-state'
import {
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  profileAdultDelegations,
  profileGuardians,
  profiles,
  users,
} from './schema'

/** Uma RR factual completa, sem nomes, licenças nem delegação de sessão aos participantes. */
export class DrizzleFamilyShowcaseRosterV2Repository implements FamilyShowcaseRosterV2Repository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  async read(input: FamilyShowcaseRosterV2Request): Promise<FamilyShowcaseRosterV2> {
    const request = FamilyShowcaseRosterV2RequestSchema.parse(input),
      started = this.clock().getTime()
    let highwater = started,
      deadline = Math.min(
        started + 2000,
        Date.parse(request.window.validUntil),
        Date.parse(request.window.sessionExpiresAt),
      )
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (
        !Number.isFinite(at) ||
        at < highwater ||
        at < Date.parse(request.window.checkedAt) ||
        at >= deadline
      )
        throw new OwnRegularSessionUnavailableError()
      highwater = at
      return at
    }
    const narrow = (value: Date | null) => {
      if (value) {
        const at = value.getTime()
        if (!Number.isFinite(at)) throw new OwnRegularSessionUnavailableError()
        deadline = Math.min(deadline, at)
      }
      assertCurrent()
    }
    assertCurrent()
    try {
      const result = await this.db.transaction(
        async (tx) => {
          const budget = async () => {
            const remaining = Math.floor(deadline - assertCurrent())
            await tx.execute(
              sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
            )
            assertCurrent()
          }
          await budget()
          const session = await readCurrentRegularSession(tx, request, new Date(started))
          assertCurrent()
          let decision: FamilyShowcaseRosterV2['decision'] = { state: 'denied' }
          if (session) {
            narrow(session.expiresAt)
            const adult = (id: string): HubSubjectSnapshot => ({
              subjectKind: 'adult_account',
              subjectId: id,
              creatorAccountSnapshotId: id,
              subjectCreatedAt: null,
            })
            const subjects = new Map<string, HubSubjectSnapshot>([
              [`adult_account:${request.actor.userId}`, adult(request.actor.userId)],
            ])
            const at = new Date(started)
            await budget()
            const families = await tx
              .select({ id: familyAccounts.id, endsAt: familyMembers.endsAt })
              .from(familyMembers)
              .innerJoin(users, eq(users.id, familyMembers.userId))
              .innerJoin(familyAccounts, eq(familyAccounts.id, familyMembers.familyId))
              .where(
                and(
                  eq(familyMembers.userId, request.actor.userId),
                  activeAccountPredicate(),
                  inArray(familyAccounts.state, ['active', 'recovery_pending']),
                  lte(familyMembers.startsAt, at),
                  or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, at)),
                ),
              )
              .orderBy(asc(familyAccounts.id))
              .limit(FAMILY_SHOWCASE_ROSTER_FAMILIES_MAX + 1)
            assertCurrent()
            if (families.length > FAMILY_SHOWCASE_ROSTER_FAMILIES_MAX)
              throw new OwnRegularSessionUnavailableError()
            for (const family of families) narrow(family.endsAt)
            if (families.length) {
              await budget()
              const adults = await tx
                .select({ id: users.id, endsAt: familyMembers.endsAt })
                .from(familyMembers)
                .innerJoin(users, eq(users.id, familyMembers.userId))
                .where(
                  and(
                    inArray(
                      familyMembers.familyId,
                      families.map((f) => f.id),
                    ),
                    activeAccountPredicate(),
                    lte(familyMembers.startsAt, at),
                    or(isNull(familyMembers.endsAt), gt(familyMembers.endsAt, at)),
                  ),
                )
                .orderBy(asc(users.id))
                .limit(FAMILY_SHOWCASE_ROSTER_ADULTS_MAX + 1)
              assertCurrent()
              if (adults.length > FAMILY_SHOWCASE_ROSTER_ADULTS_MAX)
                throw new OwnRegularSessionUnavailableError()
              for (const row of adults) {
                narrow(row.endsAt)
                subjects.set(`adult_account:${row.id}`, adult(row.id))
              }
            }
            const profileColumns = {
              id: profiles.id,
              birthDate: profiles.birthDate,
              creator: profiles.accountUserId,
              createdAt: sql<string>`to_char(${profiles.createdAt} AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
            }
            await budget()
            const guarded = await tx
              .select({
                ...profileColumns,
                endsAt: profileGuardians.endsAt,
                authorityEndsAt: guardianAuthorityDeadline(),
                delegationEndsAt: profileAdultDelegations.expiresAt,
              })
              .from(profileGuardians)
              .innerJoin(users, eq(users.id, profileGuardians.userId))
              .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
              .leftJoin(
                profileAdultDelegations,
                and(
                  eq(profileAdultDelegations.profileId, profiles.id),
                  eq(profileAdultDelegations.guardianUserId, request.actor.userId),
                ),
              )
              .innerJoin(
                guardianAuthorities,
                eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
              )
              .where(
                and(
                  guardedProfileDirectoryPredicate(request.actor.userId, at, {
                    after: null,
                    limit: FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX,
                  }),
                  // O perfil provisório da escola (sem conta) não é sujeito da Mostra da família.
                  ownedProfilePredicate(),
                ),
              )
              .orderBy(asc(profiles.id))
              .limit(FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX + 1)
            assertCurrent()
            await budget()
            const legacy = await tx
              .select(profileColumns)
              .from(profiles)
              .innerJoin(users, eq(users.id, profiles.accountUserId))
              .where(
                and(
                  legacyProfileReadPredicate(request.actor.userId, true, at),
                  ownedProfilePredicate(),
                ),
              )
              .orderBy(asc(profiles.id))
              .limit(FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX + 1)
            assertCurrent()
            if (
              guarded.length > FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX ||
              legacy.length > FAMILY_SHOWCASE_ROSTER_CHILDREN_MAX
            )
              throw new OwnRegularSessionUnavailableError()
            for (const row of guarded) {
              narrow(row.endsAt)
              narrow(row.authorityEndsAt)
              narrow(guardianParentalAgeDeadline(row.birthDate, at, row.delegationEndsAt))
            }
            for (const row of legacy) narrow(guardianParentalAgeDeadline(row.birthDate, at, null))
            for (const row of [...guarded, ...legacy])
              subjects.set(`learner_profile:${row.id}`, {
                subjectKind: 'learner_profile',
                subjectId: row.id,
                creatorAccountSnapshotId: requireProfileOwner(row.creator),
                subjectCreatedAt: row.createdAt,
              })
            decision = {
              state: 'resolved',
              subjects: [...subjects.values()].sort((a, b) =>
                `${a.subjectKind}:${a.subjectId}`.localeCompare(`${b.subjectKind}:${b.subjectId}`),
              ),
            }
          }
          assertCurrent()
          const payload = {
            source: 'auth-family-showcase-roster-v2' as const,
            request,
            decision,
            checkedAt: new Date(started).toISOString(),
            validUntil: new Date(deadline).toISOString(),
          }
          return FamilyShowcaseRosterV2Schema.parse({
            ...payload,
            snapshotHash: sha256Hex(canonicalFamilyShowcaseRosterV2(payload)),
          })
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      assertCurrent()
      return result
    } catch {
      throw new OwnRegularSessionUnavailableError()
    }
  }
}
