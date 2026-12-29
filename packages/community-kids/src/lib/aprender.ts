import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import type { CorDeFuncao } from '@sistemazero/member-shell/components/kids'
import {
  Calculator,
  FlaskConical,
  Gamepad2,
  HeartHandshake,
  Keyboard,
  Laptop,
  Lightbulb,
  type LucideIcon,
  Palette,
  PiggyBank,
  Sparkles,
  SpellCheck,
} from 'lucide-react'
import { itemHref, mainTrack, nextItem, trackAction } from './band-tracks'
import { fromTrack } from './course-return'

/**
 * As contas do Aprender, sem tela: qual trilha vai no destaque, em que ordem vêm as outras e o
 * desenho e a cor de cada matéria (os mesmos no Aprender, na trilha e no curso).
 */

const falta = (track: LearnerTrackView) => track.total > 0 && track.done < track.total
const doAluno = (view: LearnerTracksView) => [...view.official, ...view.free]

/**
 * A trilha do destaque: a que está em andamento; senão a principal da faixa; senão a primeira que
 * falta; com tudo feito, a primeira (e o destaque comemora).
 */
export function trilhaDeAgora(view: LearnerTracksView): LearnerTrackView | null {
  const todas = doAluno(view)
  const principal = mainTrack(view)
  return (
    todas.find((track) => track.done > 0 && falta(track)) ??
    (principal && falta(principal) ? principal : null) ??
    todas.find(falta) ??
    todas[0] ??
    null
  )
}

/** As outras trilhas: as que faltam primeiro, as terminadas no fim. */
export function outrasTrilhas(
  view: LearnerTracksView,
  deAgora: LearnerTrackView | null,
): LearnerTrackView[] {
  const outras = doAluno(view).filter((track) => track.id !== deAgora?.id)
  const feita = (track: LearnerTrackView) => track.total > 0 && track.done >= track.total
  return [...outras.filter((track) => !feita(track)), ...outras.filter(feita)]
}

/** A capa da próxima etapa; sem ela, a primeira que a trilha tiver. */
export function capaDaTrilha(track: Pick<LearnerTrackView, 'items'>): string | null {
  const proxima = track.items.find((item) => !item.done)
  return (
    proxima?.coverImageUrl ?? track.items.find((item) => item.coverImageUrl)?.coverImageUrl ?? null
  )
}

/** O que falta, na conta de quem está fazendo: "Faltam 5 cursos!". */
export function faltaNaTrilha(track: Pick<LearnerTrackView, 'done' | 'total' | 'items'>): string {
  const quantas = track.total - track.done
  if (quantas <= 0) return 'Você terminou a trilha!'
  if (track.done === 0) return 'Vamos começar?'
  const cursos = track.items.filter((item) => !item.done).every((item) => item.kind === 'course')
  if (quantas === 1) return cursos ? 'Falta 1 curso!' : 'Falta 1 etapa!'
  return cursos ? `Faltam ${quantas} cursos!` : `Faltam ${quantas} etapas!`
}

/** Direto para a próxima etapa; com tudo feito, ou etapa que ainda não abre, para o caminho. */
export function hrefDaTrilha(track: LearnerTrackView): string {
  const proxima = nextItem(track)
  return (
    (trackAction(track) !== 'Rever' && proxima ? itemHref(proxima, fromTrack(track.id)) : null) ??
    `/trilhas/${track.id}`
  )
}

const AREA: Readonly<Record<string, { icone: LucideIcon; cor: CorDeFuncao }>> = {
  'criacao-de-jogos': { icone: Gamepad2, cor: 'azul' },
  computacao: { icone: Laptop, cor: 'roxo' },
  empreendedorismo: { icone: Lightbulb, cor: 'laranja' },
  digitacao: { icone: Keyboard, cor: 'teal' },
  matematica: { icone: Calculator, cor: 'azul' },
  'educacao-financeira': { icone: PiggyBank, cor: 'verde' },
  'lingua-portuguesa': { icone: SpellCheck, cor: 'rosa' },
  ciencias: { icone: FlaskConical, cor: 'teal' },
  arte: { icone: Palette, cor: 'laranja' },
  'emocoes-e-convivencia': { icone: HeartHandshake, cor: 'rosa' },
}

/** O desenho e a cor da matéria; matéria nova cai no brilho azul. */
export function areaDaTrilha(slug: string | null): { icone: LucideIcon; cor: CorDeFuncao } {
  return (slug ? AREA[slug] : undefined) ?? { icone: Sparkles, cor: 'azul' }
}

const CORES: readonly CorDeFuncao[] = ['azul', 'roxo', 'verde', 'laranja', 'teal', 'rosa']

/** Uma cor por trilha, sem repetir enquanto houver cor livre: vizinhas não ficam iguais. */
export function coresDasTrilhas(
  tracks: readonly Pick<LearnerTrackView, 'areaSlug'>[],
): CorDeFuncao[] {
  const usadas = new Set<CorDeFuncao>()
  return tracks.map(({ areaSlug }, i) => {
    const daArea = areaDaTrilha(areaSlug).cor
    const cor = usadas.has(daArea)
      ? (CORES.find((livre) => !usadas.has(livre)) ?? CORES[i % CORES.length] ?? daArea)
      : daArea
    usadas.add(cor)
    return cor
  })
}
