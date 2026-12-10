import {
  type FamilyDependencyFact,
  familyContinuityMilestones,
  familyDependentStage,
} from '@sistemazero/core/family-continuity'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { profiles } from './schema'

type DependencyProfile = Pick<
  typeof profiles.$inferSelect,
  'id' | 'familyId' | 'birthDate' | 'ageVersion' | 'status' | 'custodyKind' | 'createdAt'
>

/** Apenas fatos do snapshot Auth. Não presume admissão, guarda, licença ou menoridade civil. */
export function familyDependencyFact(
  profileId: string,
  profile: DependencyProfile | undefined,
  now: Date,
): FamilyDependencyFact {
  const milestones = familyContinuityMilestones(profile?.birthDate ?? null)
  return profile?.id === profileId &&
    profile.status === 'active' &&
    profile.custodyKind === 'family_account' &&
    profile.familyId !== null &&
    Number.isFinite(now.getTime()) &&
    profile.createdAt.getTime() <= now.getTime() &&
    milestones &&
    familyDependentStage(profile.birthDate, saoPauloDayKey(now)) !== 'unknown'
    ? {
        state: 'known',
        profileId,
        familyId: profile.familyId,
        profileAgeVersion: profile.ageVersion,
        dependentUntil: milestones.dependentUntil,
      }
    : { state: 'unknown', profileId }
}
