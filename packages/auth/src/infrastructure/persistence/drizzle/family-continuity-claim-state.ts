import { ValidationError } from '@sistemazero/core/errors'
import { familyDependentStage } from '@sistemazero/core/family-continuity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { and, eq } from 'drizzle-orm'
import type { RegularSessionActor } from '../../../domain/ports/regular-session-step-up-repository.port'
import type { Database } from './db'
import { readContinuityConfirmer } from './profile-continuity-confirmer'
import {
  profileAdultOwners,
  type profileContinuityInvitations,
  profileGuardians,
  type profiles,
  users,
} from './schema'

export const continuityUnavailable = () =>
  new ValidationError(
    'Não foi possível confirmar este vínculo. Confira o convite ou peça ajuda para recuperar seu perfil.',
  )

/** A prévia e o claim leem os mesmos fatos; nenhum deles infere titularidade da guarda. */
export async function readContinuityClaimEligibility(
  tx: Pick<Database, 'select'>,
  actor: RegularSessionActor,
  profile: typeof profiles.$inferSelect,
  invitation: typeof profileContinuityInvitations.$inferSelect,
  now: Date,
  narrow: (until: Date | null) => void,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const [existing] = await tx
    .select()
    .from(profileAdultOwners)
    .where(eq(profileAdultOwners.profileId, profile.id))
    .limit(1)
  if (
    invitation.state === 'completed' &&
    existing?.userId === actor.userId &&
    existing.invitationId === invitation.id
  )
    return { kind: 'claimed' as const, owner: existing }
  if (
    existing ||
    invitation.state !== 'pending' ||
    invitation.expiresAt <= now ||
    !invitation.confirmerUserId
  )
    throw continuityUnavailable()
  narrow(invitation.expiresAt)
  await beforeSql()
  const [user] = await tx
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, actor.userId))
    .limit(1)
  if (
    !user ||
    user.email.trim().toLowerCase() !== invitation.recipientEmail ||
    actor.userId === invitation.confirmerUserId ||
    actor.userId === profile.accountUserId
  )
    throw continuityUnavailable()
  await beforeSql()
  const [guardianHistory] = await tx
    .select({ id: profileGuardians.userId })
    .from(profileGuardians)
    .where(
      and(eq(profileGuardians.profileId, profile.id), eq(profileGuardians.userId, actor.userId)),
    )
    .limit(1)
  if (guardianHistory) throw continuityUnavailable()
  const stage = familyDependentStage(profile.birthDate, saoPauloDayKey(now))
  if (
    stage === 'unknown' ||
    stage === 'minor' ||
    profile.ageVersion !== invitation.profileAgeVersion
  )
    throw continuityUnavailable()
  await beforeSql()
  const relationship = await readContinuityConfirmer(
    tx,
    invitation.confirmerUserId,
    profile.id,
    now,
  )
  if (!relationship || relationship.guardianVersion !== invitation.confirmerGuardianVersion)
    throw continuityUnavailable()
  narrow(relationship.validUntil)
  await beforeSql()
  const [otherProfile] = await tx
    .select({ id: profileAdultOwners.profileId })
    .from(profileAdultOwners)
    .where(eq(profileAdultOwners.userId, actor.userId))
    .limit(1)
  if (otherProfile) throw continuityUnavailable()
  return { kind: 'pending' as const }
}
