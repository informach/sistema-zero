import type { AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type {
  LearnerChallengeItemView,
  LearnerTracksView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { desde } from '@sistemazero/member-shell/components/kids'
import { areaName, challengeGroups } from './band-tracks'

/** A plaquinha do alto da trilha: a faixa dela, para quem já está escolhendo entre faixas. */
export function rotuloDaTrilha(faixa: AgeBand, faixaDaTrilha: string | null): string {
  const mostraAFaixa = faixa !== 'faisca' && !desde(faixa, 'visionario')
  return mostraAFaixa && faixaDaTrilha ? `Faixa ${faixaDaTrilha}` : 'Sua trilha'
}

/** Os desafios da faixa seguinte na mesma área desta trilha. Só as trilhas da faixa têm. */
export function desafioDaTrilha(
  track: Pick<LearnerTrackView, 'id' | 'areaSlug'>,
  view: LearnerTracksView | null,
  catalogo: AgeBandsCatalog | null,
): { href: string; quantos: number; area: string | null; nomes: string[] } | null {
  if (!view?.official.some((oficial) => oficial.id === track.id)) return null
  const grupos = challengeGroups(view).filter(
    (grupo) => grupo.areaSlug !== null && grupo.areaSlug === track.areaSlug,
  )
  const itens = grupos.flatMap((grupo) => grupo.items)
  const [primeiro] = grupos
  if (!primeiro || !itens.length) return null
  return {
    href: `/trilhas/desafio?trilha=${primeiro.trackId}`,
    quantos: itens.length,
    area: areaName(track.areaSlug, catalogo),
    nomes: itens.slice(0, 2).map((item) => item.title),
  }
}

/** O desafio que o Arquiteto põe em destaque: o primeiro que falta. */
export const desafioDoDestaque = (
  itens: readonly LearnerChallengeItemView[],
): LearnerChallengeItemView | undefined => itens.find((item) => !item.done) ?? itens[0]
