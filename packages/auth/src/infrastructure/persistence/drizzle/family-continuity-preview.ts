import {
  FamilyContinuityPreviewSchema,
  type FamilyContinuityTokenCommand,
  FamilyContinuityTokenCommandSchema,
} from '@sistemazero/core/family-continuity'
import { sha256Hex } from '@sistemazero/core/security'
import { eq } from 'drizzle-orm'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import type { Database } from './db'
import {
  continuityUnavailable,
  readContinuityClaimEligibility,
} from './family-continuity-claim-state'
import { readForOwnRegularSession } from './own-regular-read'
import { profileContinuityInvitations, profiles, users } from './schema'

/** A prévia não consome código, altera sessão ou grava titularidade. Claim revalida tudo sob lock. */
export async function readFamilyContinuityPreview(
  db: Database,
  clock: () => Date,
  actor: RegularSessionActor,
  input: FamilyContinuityTokenCommand,
) {
  const command = FamilyContinuityTokenCommandSchema.parse(input)
  return readForOwnRegularSession(db, clock, actor, async (tx, { now, narrow, budget }) => {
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
    return FamilyContinuityPreviewSchema.parse({
      state: 'pending',
      profileId: found.profile.id,
      label: found.profile.publicNickname?.trim() || 'Perfil de aprendizagem',
      confirmedBy: confirmer.name.trim().split(/\s+/)[0]?.slice(0, 100) || 'Responsável familiar',
      expiresAt: found.invitation.expiresAt.toISOString(),
    })
  })
}
