/** Editorial server entry. The full guide must never be imported by the browser's planning schema. */
import type { AgeBand } from '../age-bands'
import type { GuidePlanning, GuideReferenceCatalog } from '../pedagogical-planning'
import { PEDAGOGICAL_GUIDE_EDITION, PEDAGOGICAL_GUIDE_SOURCE, pedagogicalGuideForBand } from '.'

const domains = new Set([
  'Aprendizagens escolares',
  'Competências cognitivas e organização da aprendizagem',
  'Competências socioemocionais',
  'Computação',
  'Conceitos que podem aparecer na criação de jogos',
  'Habilidades relacionadas às ferramentas de criação',
])
const normalize = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')

/** References support a human-written objective; membership is never a learner assessment. */
export function guideReferenceCatalog(
  band: AgeBand,
  input: { query?: string; section?: string; selected?: readonly string[] } = {},
): GuideReferenceCatalog {
  const sections = pedagogicalGuideForBand(band).filter((section) => domains.has(section.title))
  if (input.section && !sections.some((section) => section.id === input.section))
    throw new Error('A seção não pertence a esta faixa.')
  const all = sections.flatMap((section) =>
    section.paragraphs
      .filter((row) => !row.style.startsWith('Heading'))
      .map((row) => ({
        id: row.id,
        text: row.text,
        sectionId: section.id,
        sectionTitle: section.title,
      })),
  )
  const terms = normalize(input.query?.trim().slice(0, 200) ?? '')
    .split(/\s+/u)
    .filter(Boolean)
  const matching = all.filter(
    (row) =>
      (!input.section || row.sectionId === input.section) &&
      terms.every((term) => normalize(`${row.sectionTitle} ${row.text}`).includes(term)),
  )
  return {
    ageBand: band,
    guideEdition: PEDAGOGICAL_GUIDE_EDITION,
    sourceSha256: PEDAGOGICAL_GUIDE_SOURCE.sha256,
    sections: sections.map(({ id, title }) => ({ id, title })),
    items: matching.slice(0, 20),
    selected: all.filter((row) => input.selected?.includes(row.id)).slice(0, 4),
    total: matching.length,
  }
}

export function validateGuidePlanningReference(
  planning: GuidePlanning,
  band: AgeBand = planning.ageBand,
): string | null {
  if (planning.ageBand !== band)
    return 'O planejamento e a classificação precisam usar a mesma faixa de referência.'
  if (
    planning.guideEdition !== PEDAGOGICAL_GUIDE_EDITION ||
    planning.sourceSha256 !== PEDAGOGICAL_GUIDE_SOURCE.sha256
  )
    return 'Confira a edição do guia antes de salvar o planejamento.'
  const catalog = guideReferenceCatalog(band, { selected: planning.objectiveRefs })
  if (catalog.selected.length !== planning.objectiveRefs.length)
    return 'Uma referência não pertence às aprendizagens desta faixa. Reveja os vínculos com o guia.'
  return null
}
