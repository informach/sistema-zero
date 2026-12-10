import {
  FamilyContinuityDirectoryPageSchema,
  type FamilyContinuityDirectoryQuery,
  FamilyContinuityDirectoryQuerySchema,
} from '@sistemazero/core/family-continuity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { and, asc, eq, gt, isNotNull, isNull, notExists, or, sql } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import type { Database } from './db'
import { profileAutonomousAgePredicate } from './guardian-age-state'
import { profileHasGuardianHistory } from './guardian-authority-state'
import { currentContinuityGuardianPredicate } from './profile-continuity-confirmer'
import { readCurrentRegularSession } from './regular-session-state'
import {
  guardianAuthorities,
  profileAdultOwners,
  profileContinuityInvitations,
  profileGuardians,
  profiles,
} from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

/** Descoberta nominal para confirmar continuidade. Não reutiliza o diretório de gestão infantil. */
export async function readFamilyContinuityDirectory(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  input: FamilyContinuityDirectoryQuery,
) {
  const query = FamilyContinuityDirectoryQuerySchema.parse(input)
  const now = clock(),
    start = now.getTime()
  if (!Number.isFinite(start)) throw new FamilyAuthorityUnavailableError()
  let deadline = start + 2000,
    last = start
  const assertCurrent = () => {
    const at = clock().getTime()
    if (!Number.isFinite(at) || at < last || at >= deadline)
      throw new FamilyAuthorityUnavailableError()
    last = at
    return at
  }
  try {
    return await db.transaction(
      async (tx) => {
        await tx.execute(
          sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
        )
        const session = await readCurrentRegularSession(tx, { actor }, now)
        if (
          !session ||
          session.app === 'escola' ||
          (session.authenticatedAt && session.authenticatedAt > now)
        )
          throw new UnauthorizedError('Entre novamente na sua conta.')
        deadline = Math.min(deadline, session.expiresAt.getTime())
        await tx.execute(
          sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
        )
        const rows = await tx
          .select({
            profileId: profiles.id,
            label: sql<string>`coalesce(nullif(btrim(${profiles.publicNickname}),''),'Perfil familiar')`,
            guardianUntil: profileGuardians.endsAt,
            authorityUntil: guardianAuthorities.expiresAt,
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
        deadline = Math.min(
          deadline,
          ...visible.flatMap((row) => [
            row.guardianUntil?.getTime() ?? Infinity,
            row.authorityUntil?.getTime() ?? Infinity,
            row.invitationUntil?.getTime() ?? Infinity,
          ]),
        )
        assertCurrent()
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
          validUntil: new Date(deadline).toISOString(),
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (isSqlWindowFailure(cause)) throw new FamilyAuthorityUnavailableError()
    throw cause
  }
}
