import type { LearningManifest } from '../../../../packages/core/src/learning'

/** O material é de consulta. Uma seção própria exigiria uma ação para avançar. */
export function withMaterials(document: LearningManifest, first: boolean): LearningManifest {
  if (!first) return document
  const key = 'apoios-opcionais-matematica'
  if (document.blocks.some((b) => b.key === key)) return document
  const video = document.blocks.find((b) => 'plannedVideo' in b)
  const section = video && document.sections.find((s) => s.completion?.blockIds.includes(video.key))
  if (!section) throw new Error('A abertura do curso precisa de uma seção com vídeo.')
  return {
    ...document,
    blocks: [
      ...document.blocks,
      { key, content: { kind: 'materials', title: 'Apoios opcionais do curso', items: [] } },
    ],
    sections: document.sections.map((s) =>
      s === section ? { ...s, blockKeys: [...s.blockKeys, key] } : s,
    ),
  }
}
