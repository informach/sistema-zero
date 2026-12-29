import { type ActivityAttemptState, isOpenAttemptState } from '@sistemazero/core/activity-attempts'
import { ActivityAttemptError } from '../activity-attempts/attempt'
import { deterministicSourceId } from '../gamification/source-id'

/**
 * Sugestão de atividade de um responsável a um filho (bibliotecas no Família, Etapa 3). Regras
 * puras: id determinístico por responsável e operação (o replay devolve a mesma sugestão) e o
 * andamento lido das tentativas da criança, nunca gravado na sugestão.
 */
export type ActivitySuggestionRecord = Readonly<{
  id: string
  profileId: string
  libraryId: string
  activityId: string
  revisionId: string
  variantId: string | null
  suggestedByAccountId: string
  authorizationVersion: number
  operationId: string
  requestHash: string
  state: 'open' | 'withdrawn'
  createdAt: Date
  withdrawnAt: Date | null
  withdrawnByAccountId: string | null
}>

export type NewActivitySuggestion = Omit<
  ActivitySuggestionRecord,
  'state' | 'withdrawnAt' | 'withdrawnByAccountId'
>

// Namespace FIXO (sorteado uma vez; mudar quebraria o replay das sugestões já gravadas).
const SUGGESTION_NAMESPACE = '3c9a7e21-4b5d-4f68-9a0b-1c2d3e4f5a6b'

export const suggestionIdFor = (accountId: string, operationId: string) =>
  deterministicSourceId(SUGGESTION_NAMESPACE, `${accountId}:${operationId}`)

export const suggestionNotFound = () =>
  new ActivityAttemptError('ACTIVITY_SUGGESTION_NOT_FOUND', 'Não encontramos esta sugestão.')

type AttemptFact = Readonly<{ activityId: string; state: ActivityAttemptState }>

/** Concluída em alguma tentativa vence; senão, uma aberta é "em andamento". */
export function suggestionProgress(activityId: string, attempts: readonly AttemptFact[]) {
  const mine = attempts.filter((attempt) => attempt.activityId === activityId)
  if (mine.some((attempt) => attempt.state === 'completed')) return 'completed' as const
  if (mine.some((attempt) => isOpenAttemptState(attempt.state))) return 'in_progress' as const
  return 'not_started' as const
}
