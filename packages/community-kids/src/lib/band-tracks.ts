import { AGE_BAND_DEFINITIONS, type AgeBand } from '@sistemazero/core/age-bands'
import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import {
  bandTrackLibraryProgress,
  type LearnerChallengeItemView,
  type LearnerTrackItemView,
  type LearnerTracksView,
  type LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { activityOrigin } from './activity-return'

/**
 * Trilhas por faixa (U1): como as telas do Kids mostram as trilhas (proposta de 06/12/2026, telas
 * Trilhas, Trilha e Desafio). Só apresentação: o que aparece para quem é decidido no Members.
 */

/** O nome da faixa como a equipe escreveu (as faixas editáveis); sem a leitura, o nome padrão. */
export function bandName(band: AgeBand, catalog: AgeBandsCatalog | null): string {
  return (
    catalog?.bands.find((item) => item.band === band)?.displayName ??
    AGE_BAND_DEFINITIONS[band].defaultName
  )
}

/** A cor da faixa (fundo escuro com texto branco). */
export function bandColor(band: AgeBand, catalog: AgeBandsCatalog | null): string {
  return (
    catalog?.bands.find((item) => item.band === band)?.color ??
    AGE_BAND_DEFINITIONS[band].defaultColor
  )
}

/** O nome da área (Criação de Jogos, Matemática…); `null` sem área ou sem a leitura. */
export function areaName(slug: string | null, catalog: AgeBandsCatalog | null): string | null {
  if (!slug) return null
  return catalog?.areas.find((area) => area.slug === slug)?.name ?? null
}

/**
 * Para onde o item leva: o curso pelo endereço (com `?de=`, a origem para a setinha voltar:
 * `fromTrack(id)` ou `FROM_CHALLENGES`, ver `course-return`); a atividade pela biblioteca e a
 * revisão no ar.
 */
export function itemHref(item: LearnerTrackItemView, from?: string): string | null {
  if (item.kind === 'library') {
    // A etapa biblioteca inteira (Marco B) abre a lista das atividades dela, dentro da trilha.
    const trackId =
      'trackId' in item && typeof item.trackId === 'string' ? item.trackId : trackOfOrigin(from)
    return trackId ? libraryStepHref(trackId, item.id) : null
  }
  if (item.kind === 'course')
    return item.slug ? `/cursos/${item.slug}${from ? `?de=${encodeURIComponent(from)}` : ''}` : null
  if (!item.activity) return null
  const query = new URLSearchParams({
    revisao: item.activity.revisionId,
    biblioteca: item.activity.libraryId,
  })
  const origin = activityOrigin(from)
  if (origin) query.set('de', origin)
  return `/bibliotecas/atividade/${item.id}?${query.toString()}`
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** A trilha do `?de=trilha-<id>` (a etapa biblioteca mora dentro de uma trilha). */
function trackOfOrigin(from: string | undefined): string | null {
  const id = from?.startsWith('trilha-') ? from.slice('trilha-'.length) : null
  return id && UUID.test(id) ? id.toLowerCase() : null
}

/** A lista das atividades da etapa biblioteca inteira (Marco B); a volta é para a trilha. */
export function libraryStepHref(trackId: string, libraryId: string): string {
  return `/trilhas/${encodeURIComponent(trackId)}/biblioteca/${encodeURIComponent(libraryId)}`
}

/** Uma atividade de dentro da etapa biblioteca: abre pela revisão no ar e volta para a trilha. */
export function libraryActivityHref(
  trackId: string,
  libraryId: string,
  activity: { id: string; revisionId: string },
): string {
  const query = new URLSearchParams({
    revisao: activity.revisionId,
    biblioteca: libraryId,
    de: `trilha-${trackId.toLowerCase()}`,
  })
  return `/bibliotecas/atividade/${encodeURIComponent(activity.id)}?${query.toString()}`
}

/** O estado de cada atividade dentro da etapa biblioteca: Feita, a de agora (Começar) e Ainda não. */
export function libraryActivityStates(
  library: NonNullable<LearnerTrackItemView['library']>,
): ('feita' | 'agora' | 'ainda-nao')[] {
  const next = library.activities.findIndex((activity) => !activity.done)
  return library.activities.map((activity, index) =>
    activity.done ? 'feita' : index === next ? 'agora' : 'ainda-nao',
  )
}

export type ItemAction = 'Revisar' | 'Fazer de novo' | 'Continuar' | 'Começar'

const aulas = (n: number) => (n === 1 ? '1 aula' : `${n} aulas`)

/** A linha de cada item ("Curso · 2 de 4 aulas") e o que o botão faz. */
export function itemStatus(item: LearnerTrackItemView): { line: string; action: ItemAction } {
  if (item.kind === 'library') {
    const library = item.library ?? { done: 0, total: 0 }
    const line = `Biblioteca · ${bandTrackLibraryProgress(library.done, library.total)}`
    if (item.done) return { line, action: 'Revisar' }
    return { line, action: library.done > 0 ? 'Continuar' : 'Começar' }
  }
  if (item.kind === 'activity')
    return item.done
      ? { line: 'Atividade · você já fez', action: 'Fazer de novo' }
      : { line: 'Atividade', action: 'Começar' }
  const lessons = item.lessons ?? { done: 0, total: 0 }
  if (item.done)
    return { line: `Curso · ${aulas(lessons.total)} · você completou`, action: 'Revisar' }
  if (lessons.done > 0)
    return { line: `Curso · ${lessons.done} de ${lessons.total} aulas`, action: 'Continuar' }
  return { line: `Curso · ${aulas(lessons.total)}`, action: 'Começar' }
}

/** O próximo item a fazer: o primeiro que falta, na ordem da trilha. */
export function nextItem(track: LearnerTrackView): LearnerTrackItemView | null {
  return track.items.find((item) => !item.done) ?? null
}

/** "3 de 8 · agora: A Chave do Farol" (ou só "3 de 8" com tudo feito). */
export function trackProgressLine(track: LearnerTrackView): string {
  const next = nextItem(track)
  return next && track.done > 0
    ? `${track.done} de ${track.total} · agora: ${next.title}`
    : `${track.done} de ${track.total}`
}

/** O botão da trilha: começar, continuar ou rever. */
export function trackAction(track: LearnerTrackView): 'Começar' | 'Continuar' | 'Rever' {
  if (track.total > 0 && track.done >= track.total) return 'Rever'
  return track.done > 0 ? 'Continuar' : 'Começar'
}

/** A trilha principal: a de Criação de Jogos da faixa; sem ela, a primeira oficial. */
export function mainTrack(view: LearnerTracksView): LearnerTrackView | null {
  return (
    view.official.find((track) => track.areaSlug === 'criacao-de-jogos') ?? view.official[0] ?? null
  )
}

/**
 * As trilhas que a criança completou (as da faixa, as das faixas anteriores e as livres), uma vez
 * cada: os selos do perfil e o número "trilhas completas". A régua é a da barra (feitos de total),
 * a mesma do servidor para o prêmio da trilha completa.
 */
export function completedTracks(view: LearnerTracksView): LearnerTrackView[] {
  const seen = new Set<string>()
  return [...view.official, ...view.review, ...view.free].filter((track) => {
    if (track.total === 0 || track.done < track.total || seen.has(track.id)) return false
    seen.add(track.id)
    return true
  })
}

/** As iniciais do selo da trilha ("Criação de Jogos · Faísca" → "CJ"), sem as palavras pequenas. */
export function trackInitials(name: string): string {
  return (name.split('·')[0] ?? name)
    .split(/\s+/)
    .filter((word) => word.length > 2)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}

/** O nome sem a faixa no fim: "Criação de Jogos · Explorador" → "Criação de Jogos". */
export function nomeCurtoDaTrilha(name: string): string {
  return name.split(' · ')[0]?.trim() || name
}

export interface ChallengeGroup {
  readonly trackId: string
  readonly trackName: string
  readonly areaSlug: string | null
  readonly items: readonly LearnerChallengeItemView[]
}

/** Os desafios por trilha de origem (uma trilha da faixa seguinte por área), na ordem em que vêm. */
export function challengeGroups(view: LearnerTracksView): ChallengeGroup[] {
  const groups = new Map<string, LearnerChallengeItemView[]>()
  for (const item of view.challenges?.items ?? [])
    groups.set(item.trackId, [...(groups.get(item.trackId) ?? []), item])
  return [...groups].map(([trackId, items]) => ({
    trackId,
    trackName: items[0]?.trackName ?? '',
    areaSlug: items[0]?.trackAreaSlug ?? null,
    items,
  }))
}

/** As outras trilhas em que o item também aparece (para "também está em Emoções e convivência"). */
export function alsoIn(
  view: LearnerTracksView | null,
  item: LearnerTrackItemView,
  trackId: string,
): string[] {
  if (!view) return []
  return [...view.official, ...view.free, ...view.review]
    .filter((track) => track.id !== trackId && track.items.some((other) => other.id === item.id))
    .map((track) => track.name)
}

/**
 * Marco B (B5): a unidade que começa neste item da trilha (para pôr o título dela antes), com a
 * ordem e o total; `null` no meio da unidade ou sem unidades na leitura.
 */
export function unitStartingAt(
  track: Pick<LearnerTrackView, 'units'>,
  index: number,
): { unit: NonNullable<LearnerTrackView['units']>[number]; order: number; total: number } | null {
  const units = track.units ?? []
  const order = units.findIndex((unit) => unit.start === index && unit.count > 0)
  const unit = units[order]
  return unit ? { unit, order, total: units.length } : null
}

/**
 * Marco C (C1): as trilhas do Aprender numa lista só. A que está em andamento vem primeiro (e é a
 * maior); sem nenhuma em andamento, a principal da faixa. As outras seguem na ordem do Members
 * (as oficiais da faixa e depois as livres).
 */
export function aprenderTrilhas(view: LearnerTracksView): {
  destaque: LearnerTrackView | null
  demais: LearnerTrackView[]
} {
  const todas = [...view.official, ...view.free]
  const emAndamento = todas.find((track) => track.done > 0 && track.done < track.total)
  const principal = mainTrack(view)
  const destaque =
    emAndamento ??
    (principal && principal.done < principal.total ? principal : null) ??
    todas[0] ??
    null
  return { destaque, demais: todas.filter((track) => track.id !== destaque?.id) }
}

/** "A seguir: Sequências · biblioteca inteira" (`null` com a trilha toda feita). */
export function proximaEtapa(track: Pick<LearnerTrackView, 'items'>): string | null {
  const next = track.items.find((item) => !item.done)
  if (!next) return null
  return `A seguir: ${next.title}${next.kind === 'library' ? ' · biblioteca inteira' : ''}`
}

/** "3 de 6 etapas" (e "1 de 1 etapa"). */
export function etapasLine(done: number, total: number): string {
  return `${done} de ${total} ${total === 1 ? 'etapa' : 'etapas'}`
}

const UNIDADES = [
  'zero',
  'uma',
  'duas',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
  'onze',
  'doze',
  'treze',
  'catorze',
  'quinze',
  'dezesseis',
  'dezessete',
  'dezoito',
  'dezenove',
]
const DEZENAS = [
  '',
  '',
  'vinte',
  'trinta',
  'quarenta',
  'cinquenta',
  'sessenta',
  'setenta',
  'oitenta',
  'noventa',
]

/** Número por extenso no feminino ("duas etapas"), de 0 a 99; acima disso, os algarismos. */
function etapasPorExtenso(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 99) return String(n)
  if (n < 20) return UNIDADES[n] as string
  const dezena = DEZENAS[Math.floor(n / 10)] as string
  const unidade = n % 10
  return unidade ? `${dezena} e ${UNIDADES[unidade]}` : dezena
}

/**
 * O andamento da trilha para o "Ouvir" do Zappy: uma frase inteira, com os números por extenso.
 * ⚠️ "0 de 8 etapas" solto, só com algarismos, sai embolado e errado na voz do Zappy (ElevenLabs);
 * a tela continua com `etapasLine`.
 */
export function etapasFalada(done: number, total: number): string {
  if (total <= 0) return ''
  if (total === 1)
    return done >= 1 ? 'Você já fez a etapa desta trilha.' : 'Esta trilha tem uma etapa.'
  const n = etapasPorExtenso(total)
  if (done <= 0) return `Esta trilha tem ${n} etapas. Você ainda não começou.`
  if (done >= total) return `Você fez todas as ${n} etapas.`
  return `Você já fez ${etapasPorExtenso(done)} de ${n} etapas.`
}

export interface AprenderDesafio {
  readonly trackId: string
  readonly trackName: string
  readonly areaSlug: string | null
  /** A faixa de onde o desafio vem (a seguinte). */
  readonly band: AgeBand
  readonly done: number
  readonly total: number
  readonly proxima: string | null
}

/**
 * Marco C (C1): o desafio da faixa seguinte, o último cartão da lista do Aprender (um por trilha
 * de origem). O Realizador não tem faixa seguinte: nada.
 */
export function aprenderDesafios(view: LearnerTracksView, band: AgeBand | null): AprenderDesafio[] {
  const faixa = view.challenges?.band
  if (!faixa || band === 'realizador') return []
  return challengeGroups(view).map((group) => ({
    trackId: group.trackId,
    trackName: group.trackName,
    areaSlug: group.areaSlug,
    band: faixa,
    done: group.items.filter((item) => item.done).length,
    total: group.items.length,
    proxima: proximaEtapa(group),
  }))
}
