/** Shared age-band vocabulary without schemas or runtime validation dependencies. */
export const AGE_BANDS = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const
export type AgeBand = (typeof AGE_BANDS)[number]

export function isAgeBand(value: unknown): value is AgeBand {
  return typeof value === 'string' && AGE_BANDS.some((band) => band === value)
}
