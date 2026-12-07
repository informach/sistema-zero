import {
  AGE_BAND_DEFAULT_CAPABILITIES,
  AGE_BAND_DEFINITIONS,
  AGE_BANDS,
  type AgeBand,
} from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'

/**
 * As faixas como as telas do Família mostram: o nome, a cor e as idades editados na autoria
 * (`GET /members/age-bands`) e as ferramentas que cada faixa libera hoje. Sem o catálogo (o members
 * fora), os padrões do core, para a tela nunca ficar sem nome.
 */
export interface BandNames {
  label(band: AgeBand): string
  color(band: AgeBand): string
  ageLabel(band: AgeBand): string
  /** A partir de que idade a faixa vale (o aniversário que muda a faixa). */
  minAge(band: AgeBand): number
  capabilities(band: AgeBand): readonly CreatorCapability[]
  /** A primeira faixa que libera a ferramenta (`null` = nenhuma libera). */
  firstWith(capability: CreatorCapability): AgeBand | null
}

export function bandNamesFrom(catalog: AgeBandsCatalog | null | undefined): BandNames {
  const byBand = new Map((catalog?.bands ?? []).map((item) => [item.band, item]))
  const capabilities = (band: AgeBand): readonly CreatorCapability[] =>
    byBand.get(band)?.capabilities ?? AGE_BAND_DEFAULT_CAPABILITIES[band]
  return {
    label: (band) => byBand.get(band)?.displayName ?? AGE_BAND_DEFINITIONS[band].defaultName,
    color: (band) => byBand.get(band)?.color ?? AGE_BAND_DEFINITIONS[band].defaultColor,
    ageLabel: (band) => byBand.get(band)?.ageLabel ?? AGE_BAND_DEFINITIONS[band].ageLabel,
    minAge: (band) => byBand.get(band)?.minAge ?? AGE_BAND_DEFINITIONS[band].minAge,
    capabilities,
    firstWith: (capability) =>
      AGE_BANDS.find((band) => capabilities(band).includes(capability)) ?? null,
  }
}

/** Os padrões do core (sem catálogo). */
export const DEFAULT_BAND_NAMES: BandNames = bandNamesFrom(null)
