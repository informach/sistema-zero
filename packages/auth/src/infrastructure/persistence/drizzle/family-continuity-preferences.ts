import {
  type AdultLearnerPreferencesQuery,
  AdultLearnerPreferencesQuerySchema,
  AdultLearnerPreferencesSchema,
  familyContinuityMilestones,
  familyDependentStage,
} from '@sistemazero/core/family-continuity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, asc, eq, gt, isNotNull, lte, or, sql } from 'drizzle-orm'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import { activeAccountPredicate } from './account-deletion-state'
import type { Database } from './db'
import { continuityUnavailable } from './family-continuity-claim-state'
import { guardianAuthorityDeadline } from './guardian-authority-state'
import { readForOwnRegularSession } from './own-regular-read'
import { currentContinuityGuardianPredicate } from './profile-continuity-confirmer'
import {
  guardianAuthorities,
  profileAdultDelegations,
  profileAdultOwners,
  profileGuardians,
  profiles,
  users,
} from './schema'

/** Somente o titular vê suas escolhas; uma consulta paginada, sem leitura por responsável. */
export function readAdultLearnerPreferences(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  input: AdultLearnerPreferencesQuery,
) {
  const query = AdultLearnerPreferencesQuerySchema.parse(input)
  return readForOwnRegularSession(
    db,
    clock,
    actor,
    async (tx, { now, narrow, budget, validUntil }) => {
      await budget()
      const [own] = await tx
        .select({
          owner: profileAdultOwners,
          label: profiles.publicNickname,
          birthDate: profiles.birthDate,
        })
        .from(profileAdultOwners)
        .innerJoin(profiles, eq(profiles.id, profileAdultOwners.profileId))
        .where(
          and(
            eq(profileAdultOwners.profileId, query.profileId),
            eq(profileAdultOwners.userId, actor.userId),
            lte(profileAdultOwners.confirmedAt, now),
            eq(profiles.status, 'active'),
            eq(profiles.admissionState, 'ready'),
          ),
        )
        .limit(1)
      if (!own) throw continuityUnavailable()
      const stage = familyDependentStage(own.birthDate, saoPauloDayKey(now))
      const milestones = familyContinuityMilestones(own.birthDate)
      const adultDependent = stage === 'adult_dependent'
      if (adultDependent && milestones) narrow(new Date(milestones.dependentUntil))
      const nominal = and(activeAccountPredicate(), currentContinuityGuardianPredicate(now))
      await budget()
      const rows = await tx
        .select({
          userId: profileGuardians.userId,
          label: sql<string>`coalesce(nullif(btrim(${users.firstName}),''),'Responsável anterior')`,
          eligible: sql<boolean>`coalesce(${nominal},false)`,
          guardianUntil: profileGuardians.endsAt,
          authorityUntil: guardianAuthorityDeadline(),
          delegation: profileAdultDelegations,
        })
        .from(profileGuardians)
        .innerJoin(profiles, eq(profiles.id, profileGuardians.profileId))
        .leftJoin(users, eq(users.id, profileGuardians.userId))
        .leftJoin(
          guardianAuthorities,
          eq(guardianAuthorities.id, profileGuardians.authorityDecisionRef),
        )
        .leftJoin(
          profileAdultDelegations,
          and(
            eq(profileAdultDelegations.profileId, profileGuardians.profileId),
            eq(profileAdultDelegations.guardianUserId, profileGuardians.userId),
          ),
        )
        .where(
          and(
            eq(profileGuardians.profileId, query.profileId),
            or(nominal, isNotNull(profileAdultDelegations.guardianUserId)),
            query.cursor ? gt(profileGuardians.userId, query.cursor) : undefined,
          ),
        )
        .orderBy(asc(profileGuardians.userId))
        .limit(query.limit + 1)
      for (const row of rows) {
        if (row.eligible && adultDependent) {
          narrow(row.guardianUntil)
          narrow(row.authorityUntil)
          const delegation = row.delegation
          if (
            delegation &&
            delegation.revokedAt === null &&
            delegation.grantedAt &&
            delegation.grantedAt <= now &&
            delegation.expiresAt > now
          )
            narrow(delegation.expiresAt)
        }
      }
      const visible = rows.slice(0, query.limit)
      return AdultLearnerPreferencesSchema.parse({
        ownership: {
          profileId: own.owner.profileId,
          userId: own.owner.userId,
          confirmedAt: own.owner.confirmedAt.toISOString(),
          version: own.owner.version,
        },
        label: own.label?.trim() || 'Meu perfil de aprendizagem',
        stage: stage === 'adult_dependent' || stage === 'independent' ? stage : 'review_required',
        dependentUntil: milestones?.dependentUntil ?? null,
        guardians: visible.map((row) => {
          const delegation = row.delegation
          const active =
            adultDependent &&
            row.eligible &&
            delegation?.revokedAt === null &&
            delegation.grantedAt !== null &&
            delegation.grantedAt <= now &&
            delegation.expiresAt > now
          return {
            userId: row.userId,
            label: row.label.slice(0, 100),
            version: delegation?.version ?? 0,
            permissions: active ? delegation.permissions : [],
            canDelegate: adultDependent && row.eligible,
            canWithdraw: Boolean(
              delegation && delegation.revokedAt === null && delegation.permissions.length,
            ),
            expiresAt:
              active && delegation && milestones
                ? new Date(
                    Math.min(
                      delegation.expiresAt.getTime(),
                      Date.parse(milestones.dependentUntil),
                      row.guardianUntil?.getTime() ?? Infinity,
                      row.authorityUntil?.getTime() ?? Infinity,
                    ),
                  ).toISOString()
                : (delegation?.expiresAt.toISOString() ?? null),
          }
        }),
        nextCursor: rows.length > query.limit ? (visible.at(-1)?.userId ?? null) : null,
        checkedAt: now.toISOString(),
        validUntil: validUntil(),
      })
    },
  )
}
