import type {
  ActivitySuggestionProgress,
  GuardianActivitySuggestion,
} from '@sistemazero/core/activity-guidance'

/** Uma criança que o responsável pode escolher (o diretório da guarda, conferido no Auth). */
export type LibraryChild = { id: string; name: string }

/**
 * A criança escolhida pelo `?crianca=`: só vale um perfil da lista da família (a URL nunca concede
 * nada; o servidor confere a guarda em cada leitura). Sem escolha válida, a primeira da lista.
 */
export function chosenLibraryChild(
  children: readonly LibraryChild[],
  requested: string | null | undefined,
): LibraryChild | null {
  return children.find((child) => child.id === requested) ?? children[0] ?? null
}

/** O endereço da aba com a criança escolhida. */
export function libraryChildHref(base: string, childId: string): string {
  return `${base}?${new URLSearchParams({ crianca: childId })}`
}

/**
 * "Experimentar como adulto": a criança dá o contexto da biblioteca (a licença dela) e a revisão,
 * a atividade. Sem variante, o servidor abre a primeira versão para casa. A URL não concede nada.
 */
export function demoHref(
  base: string,
  input: Readonly<{ childId: string; revisionId: string; variantId?: string | null }>,
): string {
  const query = new URLSearchParams({ crianca: input.childId, revisao: input.revisionId })
  if (input.variantId) query.set('variante', input.variantId)
  return `${base}?${query}`
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
/** Lê um uuid da consulta (`?revisao=`, `?variante=`); qualquer outra coisa é ausência. */
export function uuidParam(value: string | string[] | undefined): string | null {
  return typeof value === 'string' && UUID.test(value) ? value.toLowerCase() : null
}

const PROGRESS: Record<ActivitySuggestionProgress, string> = {
  not_started: 'Ainda não começou',
  in_progress: 'Começou',
  completed: 'Concluiu',
}

/** O andamento lido das tentativas da própria criança (a sugestão não é o registro do trabalho). */
export function suggestionProgressLabel(progress: ActivitySuggestionProgress): string {
  return PROGRESS[progress]
}

/** A sugestão aberta de uma atividade para esta criança (no máximo uma por atividade). */
export function openSuggestionFor(
  suggestions: readonly GuardianActivitySuggestion[] | null,
  activityId: string,
): GuardianActivitySuggestion | null {
  return (
    suggestions?.find(
      (suggestion) => suggestion.activityId === activityId && suggestion.state === 'open',
    ) ?? null
  )
}

/** Quem sugeriu, sem expor o outro adulto: "Você sugeriu" ou "Sugerida por outro responsável". */
export function suggestionAuthorLabel(suggestion: GuardianActivitySuggestion): string {
  return suggestion.mine ? 'Você sugeriu' : 'Sugerida pelo outro responsável'
}

/** Dia civil de São Paulo, "3 de dez.", com o ano só fora do corrente. */
export function suggestionDayLabel(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const year = (value: Date) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', year: 'numeric' }).format(
      value,
    )
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: 'numeric',
    month: 'short',
    ...(year(date) === year(now) ? {} : { year: 'numeric' }),
  }).format(date)
}

/**
 * A frase de uma recusa do BFF. Os códigos conhecidos têm frase própria; a frase do servidor só
 * passa quando é curta e sem cara de erro técnico; o resto vira a frase genérica.
 */
export function libraryErrorMessage(
  status: number,
  body: { error?: { code?: string; message?: string } } | null,
): string {
  if (status === 404) return 'Não encontramos isto para esta criança.'
  if (status === 410) return 'Esta atividade saiu da biblioteca.'
  if (status === 429) return 'Muitas tentativas seguidas. Espere um pouco e tente de novo.'
  const message = body?.error?.message?.trim()
  if (status >= 400 && status < 500 && message && message.length <= 160 && !/[{}<>]/.test(message))
    return message
  return 'Não deu para falar com a plataforma agora. Tente de novo.'
}
