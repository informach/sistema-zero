/** Editorial reference only. Do not import the complete guide into learner bundles. */
import type { AgeBand } from '../age-bands'
import official from './official.json'

export interface PedagogicalGuideParagraph {
  readonly id: string
  readonly paragraph: number
  readonly style: string
  readonly text: string
}
export interface PedagogicalGuideSection {
  readonly id: string
  readonly title: string
  readonly paragraphs: readonly PedagogicalGuideParagraph[]
}
export const PEDAGOGICAL_GUIDE_EDITION = official.edition
export const PEDAGOGICAL_GUIDE_SOURCE = {
  title: official.sourceTitle,
  sha256: official.sourceSha256,
} as const

function sections(rows: readonly PedagogicalGuideParagraph[]): PedagogicalGuideSection[] {
  const result: { id: string; title: string; paragraphs: PedagogicalGuideParagraph[] }[] = []
  for (const row of rows) {
    if (row.style === 'Heading1' || row.style === 'Heading2') {
      result.push({ id: row.id, title: row.text, paragraphs: [] })
    } else result.at(-1)?.paragraphs.push({ ...row })
  }
  return result
}

/** Copies keep a consumer from editing the official reference in memory. */
export function pedagogicalGuideForBand(band: AgeBand): readonly PedagogicalGuideSection[] {
  return sections(official.bands[band])
}
export function pedagogicalGuideCommon(): readonly PedagogicalGuideSection[] {
  return sections(official.common)
}
export function pedagogicalGuideObservation(): readonly PedagogicalGuideSection[] {
  return sections(official.observation)
}

/** Search retains the full section so that supports and caveats retain their context. */
export function searchPedagogicalGuide(
  sections: readonly PedagogicalGuideSection[],
  query: string,
): readonly PedagogicalGuideSection[] {
  const normalize = (text: string) =>
    text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')
  const terms = normalize(query.trim()).split(/\s+/u).filter(Boolean)
  return sections.filter((section) => {
    const content = normalize([section.title, ...section.paragraphs.map((p) => p.text)].join(' '))
    return terms.every((term) => content.includes(term))
  })
}
