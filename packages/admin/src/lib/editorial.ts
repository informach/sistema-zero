import {
  EDITORIAL_STAGES,
  type EditorialItemView,
  type EditorialKind,
  type EditorialStage,
  FINAL_REVIEW_CHECK,
  qualificationState,
} from '@sistemazero/core/editorial'

export type EditorialAudienceFilter = 'todos' | 'kids' | 'adult'

export interface EditorialFilters {
  kind: EditorialKind | 'todos'
  audience: EditorialAudienceFilter
}

/** As cinco colunas do quadro, na ordem da esteira, já filtradas. */
export function editorialBoard(
  items: readonly EditorialItemView[],
  filters: EditorialFilters,
): Record<EditorialStage, EditorialItemView[]> {
  const board: Record<EditorialStage, EditorialItemView[]> = {
    pauta: [],
    autoria_revisao: [],
    producao: [],
    qualificacao: [],
    publicado: [],
  }
  for (const item of items) {
    if (filters.kind !== 'todos' && item.kind !== filters.kind) continue
    if (filters.audience !== 'todos' && item.audience !== filters.audience) continue
    board[item.stage].push(item)
  }
  for (const stage of EDITORIAL_STAGES)
    board[stage].sort((a, b) => {
      // Com prazo primeiro (o mais perto antes); sem prazo, o mais recente antes.
      if (a.dueOn && b.dueOn) return a.dueOn.localeCompare(b.dueOn)
      if (a.dueOn) return -1
      if (b.dueOn) return 1
      return b.updatedAt.localeCompare(a.updatedAt)
    })
  return board
}

export type DueState = 'sem_prazo' | 'em_dia' | 'vence_hoje' | 'atrasado'

export function dueState(dueOn: string | null, today: string): DueState {
  if (!dueOn) return 'sem_prazo'
  if (dueOn < today) return 'atrasado'
  if (dueOn === today) return 'vence_hoje'
  return 'em_dia'
}

export function dueLabel(dueOn: string | null, today: string): string | null {
  if (!dueOn) return null
  const [year, month, day] = dueOn.split('-')
  const date = `${day}/${month}${year === today.slice(0, 4) ? '' : `/${year}`}`
  const state = dueState(dueOn, today)
  if (state === 'atrasado') return `Atrasado desde ${date}`
  if (state === 'vence_hoje') return 'Vence hoje'
  return `Prazo ${date}`
}

export function qualificationLabel(item: EditorialItemView): string {
  const state = qualificationState(item.kind, item.checks)
  return state.complete ? 'Qualificado' : `Qualificação ${state.done} de ${state.total}`
}

export type PublishState =
  | { kind: 'publicado' }
  | { kind: 'pelo_conteudo'; missing: number }
  | { kind: 'falta'; missing: number }
  | { kind: 'pronto' }

/**
 * O que o item oferece para publicar: sem conteúdo ligado, fecha pelo quadro com a lista completa;
 * com conteúdo ligado, publica pelo editor dele (e fecha pelo quadro só se o conteúdo já está no
 * ar, o que o Members confere).
 */
export function publishState(item: EditorialItemView): PublishState {
  if (item.stage === 'publicado') return { kind: 'publicado' }
  const missing = qualificationState(item.kind, item.checks).missing.length
  if (item.target) return { kind: 'pelo_conteudo', missing }
  return missing === 0 ? { kind: 'pronto' } : { kind: 'falta', missing }
}

/** "Falta 1 conferência" / "Faltam 3 conferências". */
export function missingSentence(missing: number): string {
  return missing === 1 ? 'Falta 1 conferência.' : `Faltam ${missing} conferências.`
}

/** Por que a pessoa não pode marcar a revisão final, quando não pode. */
export function finalReviewBlock(item: EditorialItemView, userId: string): string | null {
  if (!item.author) return 'Registre quem fez o conteúdo antes da revisão final.'
  if (item.author.userId === userId) return 'Quem fez o conteúdo não marca a própria revisão.'
  return null
}

export const FINAL_REVIEW = FINAL_REVIEW_CHECK
