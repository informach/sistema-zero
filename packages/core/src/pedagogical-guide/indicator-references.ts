/** Server/editorial only: no complete guide in reporting browser bundles. */
import { AGE_BANDS } from '../age-bands'
import { PEDAGOGICAL_AREAS, type PedagogicalIndicatorFilters } from '../pedagogical-indicators'
import { PEDAGOGICAL_GUIDE_EDITION, PEDAGOGICAL_GUIDE_SOURCE, pedagogicalGuideForBand } from '.'

export { PEDAGOGICAL_GUIDE_EDITION, PEDAGOGICAL_GUIDE_SOURCE }

const areas = new Set<string>(Object.values(PEDAGOGICAL_AREAS))
export function indicatorGuideReferences(
  input: Pick<PedagogicalIndicatorFilters, 'band' | 'area' | 'objectiveRef'> = {},
) {
  return (input.band ? [input.band] : AGE_BANDS).flatMap((band) =>
    pedagogicalGuideForBand(band)
      .filter(
        (section) =>
          areas.has(section.title) &&
          (!input.area || section.title === PEDAGOGICAL_AREAS[input.area]),
      )
      .flatMap((section) =>
        section.paragraphs
          .filter(
            (row) =>
              !row.style.startsWith('Heading') &&
              (!input.objectiveRef || row.id === input.objectiveRef),
          )
          .map((row) => row.id),
      ),
  )
}

export function indicatorGuideSection(
  band: import('../age-bands').AgeBand,
  area: keyof typeof PEDAGOGICAL_AREAS,
) {
  return pedagogicalGuideForBand(band).find((s) => s.title === PEDAGOGICAL_AREAS[area])?.id
}
