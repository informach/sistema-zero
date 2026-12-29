import type {
  ActivitySuggestionRecord,
  NewActivitySuggestion,
} from '../activity-suggestions/suggestion'

/**
 * Persistência das sugestões de atividade. As escritas recebem a transação da operação do
 * responsável (`inGuardianOperation`: ledger, trava da revisão e orçamento de tempo) e o
 * `beforeSql` dela, conferido antes de cada instrução.
 */
export interface ActivitySuggestionStore<Tx = unknown> {
  openFor(
    tx: Tx,
    profileId: string,
    activityId: string,
    beforeSql: () => Promise<void>,
  ): Promise<ActivitySuggestionRecord | null>
  /** Corrida com outra sugestão aberta (índice único) devolve `null`, nunca 500. */
  insert(
    tx: Tx,
    suggestion: NewActivitySuggestion,
    beforeSql: () => Promise<void>,
  ): Promise<ActivitySuggestionRecord | null>
  /** Idempotente: retirar uma sugestão já retirada não muda nada. */
  withdraw(
    tx: Tx,
    id: string,
    byAccountId: string,
    at: Date,
    beforeSql: () => Promise<void>,
  ): Promise<void>
  find(
    id: string,
    tx?: Tx,
    beforeSql?: () => Promise<void>,
  ): Promise<ActivitySuggestionRecord | null>
  openPageForProfile(
    profileId: string,
    query: ActivitySuggestionPageQuery,
    tx: Tx,
    beforeSql: () => Promise<void>,
  ): Promise<{
    items: readonly ActivitySuggestionRecord[]
    nextCursor: ActivitySuggestionCursor | null
    hasMore: boolean
  }>
}

import type {
  ActivitySuggestionCursor,
  ActivitySuggestionPageQuery,
} from '@sistemazero/core/activity-guidance'
