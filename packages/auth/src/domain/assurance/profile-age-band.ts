import type { AgeAssuranceDecision } from '@sistemazero/core/family-identity'
import { ageOnDay } from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'

/** One product-calendar calculation for declaration, assessment and current qualification. */
export function profileAgeBandAt(
  birthDate: string | null,
  at: Date,
): AgeAssuranceDecision['ageBand'] {
  const age = birthDate ? ageOnDay(birthDate, saoPauloDayKey(at)) : null
  return age === null
    ? null
    : age < 13
      ? 'under_13'
      : age < 16
        ? '13_to_15'
        : age < 18
          ? '16_to_17'
          : 'adult'
}
