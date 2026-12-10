import { ageInFullYears, birthdayForAge, isCalendarDay } from '../age-bands'
import { saoPauloDayStart } from '../time'

/** Autonomia civil e elegibilidade financeira são marcos diferentes. */
export const FAMILY_AUTONOMY_AGE = 18
export const FAMILY_DEPENDENT_END_AGE = 25

export type FamilyDependentStage = 'minor' | 'adult_dependent' | 'independent' | 'unknown'

export function familyDependentStage(
  birthDate: string | null,
  today: string,
): FamilyDependentStage {
  const age = birthDate === null ? null : ageInFullYears(birthDate, today)
  if (age === null) return 'unknown'
  if (age < FAMILY_AUTONOMY_AGE) return 'minor'
  return age < FAMILY_DEPENDENT_END_AGE ? 'adult_dependent' : 'independent'
}

/** Limites exclusivos: o estado muda no primeiro instante do aniversário em São Paulo. */
export function familyContinuityMilestones(
  birthDate: string | null,
): Readonly<{ autonomyAt: string; dependentUntil: string }> | null {
  if (!isCalendarDay(birthDate)) return null
  return {
    autonomyAt: saoPauloDayStart(birthdayForAge(birthDate, FAMILY_AUTONOMY_AGE)).toISOString(),
    dependentUntil: saoPauloDayStart(
      birthdayForAge(birthDate, FAMILY_DEPENDENT_END_AGE),
    ).toISOString(),
  }
}
