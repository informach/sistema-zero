import {
  type ActivityAttemptCard,
  type ActivityAttemptState,
  isOpenAttemptState,
} from '@sistemazero/core/activity-attempts'
import type { LearnerActivitySuggestion } from '@sistemazero/core/activity-guidance'
import type { SchoolLearnerHomeActivityView } from '@sistemazero/core/institutions'

/**
 * Marco B (B3): o "Para fazer" de casa (a `/atividades` do Kids), sem estado de servidor: o que
 * entra em cada parte e as palavras de cada estado. Só o que está pendente: o que a criança já
 * terminou sai daqui (a trilha guarda o feito).
 *
 * - Da escola: todas as atividades abertas que ela recebeu, também as só de sala ("Fazer na
 *   escola", travado), com o prazo, a professora e o ponto do recado não lido.
 * - Da família: as sugestões dos responsáveis ainda não terminadas (nunca no Realizador, 18+).
 * - Continuar: as tentativas começadas e não terminadas que não são de uma sugestão.
 */

export type ParaFazerState = 'nao-comecou' | 'em-construcao' | 'em-pausa' | 'aguardando'

export const PARA_FAZER_STATE_LABELS: Readonly<Record<ParaFazerState, string>> = {
  'nao-comecou': 'Ainda não começou',
  'em-construcao': 'Em construção',
  'em-pausa': 'Em pausa',
  aguardando: 'Aguardando validação',
}

/** O estado pendente de uma tentativa; `null` = já terminou (ou foi deixada) e sai do Para fazer. */
export function paraFazerState(state: ActivityAttemptState | null): ParaFazerState | null {
  if (state === null) return 'nao-comecou'
  if (state === 'paused') return 'em-pausa'
  if (state === 'closed_pending_validation') return 'aguardando'
  if (isOpenAttemptState(state)) return 'em-construcao'
  return null
}

export interface ParaFazerFamilyItem {
  readonly suggestion: LearnerActivitySuggestion
  readonly state: ParaFazerState
}

export interface ParaFazerContinueItem {
  readonly attempt: ActivityAttemptCard
  readonly state: ParaFazerState
}

/** As três partes; `null` numa parte = a leitura dela falhou (a tela diz, nunca vira vazio). */
export interface ParaFazerView {
  readonly school: readonly SchoolLearnerHomeActivityView[] | null
  /** `null` também quando a parte não existe para a faixa (Realizador). */
  readonly family: readonly ParaFazerFamilyItem[] | null
  readonly continuing: readonly ParaFazerContinueItem[] | null
  /** O que ela terminou por último (o Explorador mostra em "Você já fez"); não conta no pendente. */
  readonly done?: readonly ActivityAttemptCard[]
  /** Alguma parte falhou ao ler. */
  readonly partial: boolean
}

/** Quantas atividades terminadas o "Você já fez" mostra. */
export const PARA_FAZER_DONE_MAX = 3

/** Junta as leituras: só o pendente, sem repetir na "Continuar" o que já está na "Da família". */
export function composeParaFazer(input: {
  school: readonly SchoolLearnerHomeActivityView[] | null
  suggestions: readonly LearnerActivitySuggestion[] | null
  attempts: readonly ActivityAttemptCard[] | null
  /** O Realizador (18+) não tem "Da família". */
  withFamily: boolean
}): ParaFazerView {
  const family = input.withFamily
    ? (input.suggestions?.flatMap((suggestion) => {
        const state = paraFazerState(suggestion.attempt?.state ?? null)
        return state ? [{ suggestion, state }] : []
      }) ?? null)
    : null
  const suggested = new Set(
    (input.withFamily ? (input.suggestions ?? []) : []).map((item) => item.activityId),
  )
  const continuing =
    input.attempts?.flatMap((attempt) => {
      const state = paraFazerState(attempt.state)
      if (!state || state === 'nao-comecou' || suggested.has(attempt.activityId)) return []
      return [{ attempt, state }]
    }) ?? null
  const done = (input.attempts ?? [])
    .filter((attempt) => attempt.state === 'completed')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, PARA_FAZER_DONE_MAX)
  return {
    school: input.school,
    family,
    continuing,
    ...(done.length ? { done } : {}),
    partial:
      input.school === null ||
      input.attempts === null ||
      (input.withFamily && input.suggestions === null),
  }
}

/** Há alguma coisa para fazer (o destaque do Aprender só aparece com alguma). */
export function paraFazerCount(view: ParaFazerView): number {
  return (view.school?.length ?? 0) + (view.family?.length ?? 0) + (view.continuing?.length ?? 0)
}

export type ParaFazerHighlight =
  | { readonly kind: 'escola'; readonly item: SchoolLearnerHomeActivityView }
  | { readonly kind: 'familia'; readonly item: ParaFazerFamilyItem }
  | { readonly kind: 'continuar'; readonly item: ParaFazerContinueItem }

/**
 * O destaque "Para fazer" do Aprender: até `max` cartões, a escola primeiro (o prazo mais perto
 * vem primeiro do servidor), depois a família e o que a criança começou.
 */
export function paraFazerHighlights(view: ParaFazerView, max = 3): ParaFazerHighlight[] {
  return [
    ...(view.school ?? []).map((item) => ({ kind: 'escola' as const, item })),
    ...(view.family ?? []).map((item) => ({ kind: 'familia' as const, item })),
    ...(view.continuing ?? []).map((item) => ({ kind: 'continuar' as const, item })),
  ].slice(0, max)
}

const WEEKDAY = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' })
const DAY_MONTH = new Intl.DateTimeFormat('pt-BR', {
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

/** "até terça, 16 de março" (o dia do prazo, como a escola marcou). */
export function paraFazerDue(dueOn: string): string {
  const date = new Date(`${dueOn}T12:00:00.000Z`)
  if (Number.isNaN(date.getTime())) return ''
  const weekday = WEEKDAY.format(date).replace('-feira', '')
  return `até ${weekday}, ${DAY_MONTH.format(date)}`
}

/** "1 recado novo da professora" (o ponto vermelho do cartão). */
export function paraFazerUnread(count: number): string | null {
  if (count <= 0) return null
  return count === 1 ? '1 recado novo da professora' : `${count} recados novos da professora`
}
