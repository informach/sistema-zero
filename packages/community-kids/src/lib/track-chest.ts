import type {
  LearnerTrackChestView,
  LearnerTrackItemView,
  LearnerTrackUnitView,
  LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { itemHref } from './band-tracks'
import { fromTrack } from './course-return'

/**
 * O baú no fim de uma unidade da trilha (Marco B, B5). O da última também é "da unidade" (decisão da
 * dona, 12/12). `unitId` é o da unidade ou, na "Unidade 1" implícita, o da trilha.
 */
export interface TrackChestTarget {
  readonly trackId: string
  readonly trackName: string
  readonly unitId: string
  readonly unitTitle: string
  /** A última unidade: ao abrir, a pessoa também terminou a trilha. */
  readonly last: boolean
}

/** O que falta para o baú abrir. */
export interface FaltaParaOBau {
  readonly quantos: number
  /** Tudo o que falta é curso ("Faltam 3 cursos"); senão, "etapas". */
  readonly soCursos: boolean
  readonly proximo: { readonly titulo: string; readonly href: string | null } | null
  /** As etapas da unidade, para mostrar os selos: o que já está feito e o que falta. */
  readonly etapas: readonly LearnerTrackItemView[]
}

const quantasEtapas = ({ quantos, soCursos }: Pick<FaltaParaOBau, 'quantos' | 'soCursos'>) =>
  `${quantos === 1 ? 'Falta 1' : `Faltam ${quantos}`} ${soCursos ? 'curso' : 'etapa'}${quantos === 1 ? '' : 's'}`

/** "Falta 1 curso para abrir": o título da Faísca, que não leva frase embaixo. */
export const tituloDoQueFalta = (falta: FaltaParaOBau): string =>
  `${quantasEtapas(falta)} para abrir`

/** "Faltam 3 cursos. O próximo é “Guarda-estrelas”." */
export function frasesDoQueFalta(falta: Omit<FaltaParaOBau, 'etapas'>): string[] {
  return [
    `${quantasEtapas(falta)}.`,
    ...(falta.proximo ? [`O próximo é “${falta.proximo.titulo}”.`] : []),
  ]
}

/** O que falta na unidade para o baú dela abrir (`null` com tudo feito). */
export function faltaNaUnidade(
  track: Pick<LearnerTrackView, 'id' | 'items'>,
  unidade: Pick<LearnerTrackUnitView, 'start' | 'count'>,
): FaltaParaOBau | null {
  const etapas = track.items.slice(unidade.start, unidade.start + unidade.count)
  const faltam = etapas.filter((item) => !item.done)
  const proximo = faltam[0]
  if (!proximo) return null
  return {
    quantos: faltam.length,
    soCursos: faltam.every((item) => item.kind === 'course'),
    proximo: { titulo: proximo.title, href: itemHref(proximo, fromTrack(track.id)) },
    etapas,
  }
}

/** "+80 XP e 15 moedas". */
export function chestPrizeLine(chest: Pick<LearnerTrackChestView, 'xp' | 'coins'>): string {
  const moedas = chest.coins === 1 ? '1 moeda' : `${chest.coins} moedas`
  return chest.coins > 0 ? `+${chest.xp} XP e ${moedas}` : `+${chest.xp} XP`
}

/** O endereço do BFF que abre o baú da unidade. */
export function chestClaimPath(target: TrackChestTarget): string {
  return `/api/members/band-tracks/${encodeURIComponent(target.trackId)}/units/${encodeURIComponent(target.unitId)}/chest/claim`
}

/** O nome e a linha do baú em cada estado (no Realizador, "Recompensa"). */
export function chestLabels(
  chest: LearnerTrackChestView,
  recompensa: boolean,
): { title: string; line: string } {
  const nome = `${recompensa ? 'Recompensa' : 'Baú'} da unidade`
  if (chest.state === 'aberto')
    return { title: recompensa ? `${nome}: recebida` : 'Baú aberto', line: chestPrizeLine(chest) }
  if (chest.state === 'pronto') return { title: nome, line: chestPrizeLine(chest) }
  return {
    title: nome,
    line: recompensa ? 'Disponível ao concluir a unidade' : 'Abre quando a unidade terminar',
  }
}

/** Os baús das unidades de uma trilha: o alvo de cada um. */
export function unitChestTargets(track: {
  id: string
  name: string
  units?: readonly { id: string; title: string }[]
}): TrackChestTarget[] {
  const units = track.units ?? []
  return units.map((unit, index) => ({
    trackId: track.id,
    trackName: track.name,
    unitId: unit.id,
    unitTitle: unit.title,
    last: index === units.length - 1,
  }))
}
