import {
  FamilyContinuityPreviewSchema,
  type FamilyContinuityTokenCommand,
  FamilyContinuityTokenCommandSchema,
} from '@sistemazero/core/family-continuity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { FamilyAuthorityUnavailableError } from '../../../domain/family/family.errors'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import type { Database } from './db'
import {
  continuityUnavailable,
  readContinuityClaimEligibility,
} from './family-continuity-claim-state'
import { readCurrentRegularSession } from './regular-session-state'
import { profileContinuityInvitations, profiles, users } from './schema'
import { isSqlWindowFailure } from './sql-window-failure'

/** A prévia não consome código, altera sessão ou grava titularidade. Claim revalida tudo sob lock. */
export async function readFamilyContinuityPreview(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  input: FamilyContinuityTokenCommand,
) {
  const command = FamilyContinuityTokenCommandSchema.parse(input)
  const now = clock(),
    start = now.getTime()
  let last = start,
    deadline = start + 2000
  const assertCurrent = () => {
    const at = clock().getTime()
    if (![at, start, deadline].every(Number.isFinite) || at < last || at >= deadline)
      throw new FamilyAuthorityUnavailableError()
    last = at
    return at
  }
  const narrow = (until: Date | null) => {
    if (until) deadline = Math.min(deadline, until.getTime())
    assertCurrent()
  }
  try {
    return await db.transaction(
      async (tx) => {
        const budget = async () => {
          await tx.execute(
            sql`select set_config('statement_timeout',${`${Math.max(1, deadline - assertCurrent())}ms`},true)`,
          )
        }
        await budget()
        const session = await readCurrentRegularSession(tx, { actor }, now)
        if (
          !session ||
          session.app === 'escola' ||
          (session.authenticatedAt && session.authenticatedAt > now)
        )
          throw new UnauthorizedError('Entre novamente na sua conta.')
        narrow(session.expiresAt)
        await budget()
        const [found] = await tx
          .select({ profile: profiles, invitation: profileContinuityInvitations })
          .from(profileContinuityInvitations)
          .innerJoin(profiles, eq(profiles.id, profileContinuityInvitations.profileId))
          .where(eq(profileContinuityInvitations.tokenHash, sha256Hex(command.token)))
          .limit(1)
        if (found?.profile.status !== 'active' || found.profile.admissionState !== 'ready')
          throw continuityUnavailable()
        const eligibility = await readContinuityClaimEligibility(
          tx,
          actor,
          found.profile,
          found.invitation,
          now,
          narrow,
          budget,
        )
        if (eligibility.kind === 'claimed') {
          assertCurrent()
          return FamilyContinuityPreviewSchema.parse({
            state: 'completed',
            ownership: {
              profileId: eligibility.owner.profileId,
              userId: eligibility.owner.userId,
              version: eligibility.owner.version,
              confirmedAt: eligibility.owner.confirmedAt.toISOString(),
            },
          })
        }
        await budget()
        const confirmerId = found.invitation.confirmerUserId
        if (!confirmerId) throw continuityUnavailable()
        const [confirmer] = await tx
          .select({ name: users.firstName })
          .from(users)
          .where(eq(users.id, confirmerId))
          .limit(1)
        if (!confirmer) throw continuityUnavailable()
        assertCurrent()
        return FamilyContinuityPreviewSchema.parse({
          state: 'pending',
          profileId: found.profile.id,
          label: found.profile.publicNickname?.trim() || 'Perfil de aprendizagem',
          confirmedBy:
            confirmer.name.trim().split(/\s+/)[0]?.slice(0, 100) || 'Responsável familiar',
          expiresAt: found.invitation.expiresAt.toISOString(),
        })
      },
      { isolationLevel: 'repeatable read', accessMode: 'read only' },
    )
  } catch (cause) {
    if (isSqlWindowFailure(cause)) throw new FamilyAuthorityUnavailableError()
    throw cause
  }
}
