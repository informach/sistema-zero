import { ageInFullYears } from '@sistemazero/core/age-bands'

/** A origem é o próprio perfil autenticado, nunca a faixa Realizador ou uma data do cliente. */
export function ownContinuationNoticeDue(
  profile: { id: string; birthDate: string | null } | null | undefined,
  viewerId: string,
  today: string,
) {
  if (profile?.id !== viewerId || !profile.birthDate) return false
  const age = ageInFullYears(profile.birthDate, today)
  return age !== null && age >= 25
}
