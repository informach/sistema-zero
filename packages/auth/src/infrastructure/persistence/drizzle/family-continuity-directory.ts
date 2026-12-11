import {
  FamilyContinuityDirectoryPageSchema,
  type FamilyContinuityDirectoryQuery,
  FamilyContinuityDirectoryQuerySchema,
} from '@sistemazero/core/family-continuity'
import { and, asc, eq, gt, isNotNull, isNull, notExists, or, sql } from 'drizzle-orm'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import type { Database } from './db'
import { profileAutonomousAgePredicate } from './guardian-age-state'
import { guardianAuthorityDeadline, profileHasGuardianHistory } from './guardian-authority-state'
import { readForOwnRegularSession } from './own-regular-read'
import { currentContinuityGuardianPredicate } from './profile-continuity-confirmer'
import {
  guardianAuthorities,
  profileAdultOwners,
  profileContinuityInvitations,
  profileGuardians,
  profiles,
} from './schema'

/** Descoberta nominal para confirmar continuidade. Não reutiliza o diretório de gestão infantil. */
export async function readFamilyContinuityDirectory(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  input: FamilyContinuityDirectoryQuery,
) {
  const query = FamilyContinuityDirectoryQuerySchema.parse(input)
  return readForOwnRegularSession(
    db,
    clock,
    actor,
    async (tx, { now, narrow, budget, validUntil }) => {
      await budget()
      const rows = await tx
        .select({
          profileId: profiles.id,
          label: sql<string>`coalesce(nullif(btrim(${profiles.publicNickname}),''),'Perfil familiar')`,
          guardianUntil: profileGuardians.endsAt,
          authorityUntil: guardianAuthorityDeadline(),
          invitationId: profileContinuityInvitations.id,
          invitationUntil: profileContinuityInvitations.expiresAt,
          confirmerId: profileContinuityInvitations.confirmerUserId,
        })
        .from(profiles)
        .leftJoin(
          profileGuardians,
          and(
            eq(profileGuardians.profileId, profiles.id),
            eq(profileGuardians.userId, actor.userId),
          ),
        )
        .leftJoin(guardianAuthorities, currentContinuityGuardianPredicate(now))
        .leftJoin(
          profileContinuityInvitations,
          and(
            eq(profileContinuityInvitations.profileId, profiles.id),
            eq(profileContinuityInvitations.state, 'pending'),
            gt(profileContinuityInvitations.expiresAt, now),
          ),
        )
        .where(
          and(
            eq(profiles.status, 'active'),
            eq(profiles.admissionState, 'ready'),
            profileAutonomousAgePredicate(now),
            notExists(
              tx
                .select({ id: profileAdultOwners.profileId })
                .from(profileAdultOwners)
                .where(eq(profileAdultOwners.profileId, profiles.id)),
            ),
            or(
              and(eq(profiles.custodyKind, 'family_account'), isNotNull(guardianAuthorities.id)),
              and(
                isNull(profiles.custodyKind),
                eq(profiles.accountUserId, actor.userId),
                sql`not ${profileHasGuardianHistory()}`,
              ),
            ),
            query.cursor ? gt(profiles.id, query.cursor) : undefined,
          ),
        )
        .orderBy(asc(profiles.id))
        .limit(query.limit + 1)
      const visible = rows.slice(0, query.limit)
      for (const row of rows) {
        narrow(row.guardianUntil)
        narrow(row.authorityUntil)
        narrow(row.invitationUntil)
      }
      return FamilyContinuityDirectoryPageSchema.parse({
        items: visible.map((row) => ({
          profileId: row.profileId,
          label: row.label,
          invitation:
            row.invitationId && row.invitationUntil
              ? {
                  requestId: row.invitationId,
                  expiresAt: row.invitationUntil.toISOString(),
                  canWithdraw: row.confirmerId === actor.userId,
                }
              : null,
        })),
        nextCursor: rows.length > query.limit ? (visible.at(-1)?.profileId ?? null) : null,
        checkedAt: now.toISOString(),
        validUntil: validUntil(),
      })
    },
  )
}
