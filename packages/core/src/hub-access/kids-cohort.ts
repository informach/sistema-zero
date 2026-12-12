import type { AgeBand } from '../age-bands'

export const KIDS_COMMUNITY_COHORTS = ['curated', 'selected', 'minor', 'adult'] as const
export type KidsCommunityCohort = (typeof KIDS_COMMUNITY_COHORTS)[number]

/** Social boundaries use personal age, never the curricular class band. */
export function kidsCommunityCohort(band: AgeBand | null): KidsCommunityCohort | null {
  if (band === null) return null
  if (band === 'faisca') return 'curated'
  if (band === 'explorador') return 'selected'
  return band === 'realizador' ? 'adult' : 'minor'
}
