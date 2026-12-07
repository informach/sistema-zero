/**
 * Trilhas por faixa (T8): as ferramentas de quem aprende.
 * - Criança: a política da faixa efetiva ∪ o que alguma faixa já liberou (guardado) ∪ o que a
 *   Jornada do Criador concedeu (histórico). Nada liberado é retirado.
 * - Sem faixa conhecida (sem data de nascimento e sem turma): a política da primeira faixa, para a
 *   criança nunca ficar sem as ferramentas de começo.
 * - Adulto: Realizador (a política padrão do Realizador tem tudo).
 * - `next`: o que a faixa seguinte acrescenta ao que a pessoa já tem (para "chega na próxima faixa").
 */
import { AGE_BAND_DEFAULT_CAPABILITIES, AGE_BANDS, type AgeBand, nextAgeBand } from '../age-bands'
import { type CreatorCapability, effectiveCapabilities, normalizeCapabilities } from './index'

export interface LearnerToolsView {
  readonly band: AgeBand | null
  readonly capabilities: readonly CreatorCapability[]
  readonly next: { readonly band: AgeBand; readonly adds: readonly CreatorCapability[] } | null
}

/** A política de uma faixa: a gravada na autoria, ou o padrão do core. */
export function bandTools(
  policy: ReadonlyMap<AgeBand, readonly CreatorCapability[]>,
  band: AgeBand,
): readonly CreatorCapability[] {
  return normalizeCapabilities(policy.get(band) ?? AGE_BAND_DEFAULT_CAPABILITIES[band])
}

export function learnerToolsView(input: {
  readonly band: AgeBand | null
  readonly policy: ReadonlyMap<AgeBand, readonly CreatorCapability[]>
  readonly retained: readonly CreatorCapability[]
  readonly legacyJourney: readonly CreatorCapability[]
}): LearnerToolsView {
  const policyBand = input.band ?? (AGE_BANDS[0] as AgeBand)
  const capabilities = effectiveCapabilities({
    band: bandTools(input.policy, policyBand),
    retained: input.retained,
    legacyJourney: input.legacyJourney,
  })
  const following = input.band === null ? null : nextAgeBand(input.band)
  const adds = following
    ? bandTools(input.policy, following).filter((capability) => !capabilities.includes(capability))
    : []
  return {
    band: input.band,
    capabilities,
    next: following && adds.length > 0 ? { band: following, adds } : null,
  }
}
