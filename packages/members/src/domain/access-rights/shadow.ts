import type { LicenseCoverage } from './access-decision'

export const SHADOW_OUTCOMES = [
  'agree_allowed',
  'agree_denied',
  'legacy_only',
  'license_only',
  'license_unavailable',
] as const
export type ShadowOutcome = (typeof SHADOW_OUTCOMES)[number]

/**
 * Comparação em sombra entre o guard antigo e a camada de licença nova. `legacy_only` é o
 * esperado até a migração explícita dos direitos antigos; `license_only` precisa de explicação.
 * Nunca muda a resposta do guard antigo.
 */
export function shadowOutcome(
  legacyAllowed: boolean,
  coverage: LicenseCoverage['state'],
): ShadowOutcome {
  if (coverage === 'unavailable') return 'license_unavailable'
  const covered = coverage === 'covered'
  if (covered && legacyAllowed) return 'agree_allowed'
  if (!covered && !legacyAllowed) return 'agree_denied'
  return legacyAllowed ? 'legacy_only' : 'license_only'
}
