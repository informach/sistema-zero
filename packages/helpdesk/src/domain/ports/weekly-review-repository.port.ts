import type {
  TeamPerson,
  WeeklyAgreementState,
  WeeklyAgreementView,
  WeeklyLearningView,
  WeeklySignals,
} from '@sistemazero/core/team-operations'

export interface ClosedWeek {
  weekStart: string
  signals: WeeklySignals
  closedBy: TeamPerson
  closedAt: string
}

/**
 * Revisão da semana (melhoria do admin, Lote 14): a semana fechada com os sinais congelados, os
 * combinados e os aprendizados.
 */
export interface WeeklyReviewRepository {
  closedWeek(weekStart: string): Promise<ClosedWeek | null>
  /** Fecha a semana na trava da semana; `false` se ela já estava fechada (a primeira vence). */
  closeWeek(week: ClosedWeek): Promise<boolean>
  agreementsOfWeek(weekStart: string): Promise<WeeklyAgreementView[]>
  /** Combinados em aberto de semanas anteriores a `weekStart`, os mais antigos primeiro. */
  openAgreementsBefore(weekStart: string, limit: number): Promise<WeeklyAgreementView[]>
  getAgreement(id: string): Promise<WeeklyAgreementView | null>
  /**
   * Grava o combinado se a semana não estiver fechada e tiver menos de `max` combinados, na
   * mesma trava do fechamento (um fechamento ao mesmo tempo não deixa o combinado entrar).
   */
  addAgreement(agreement: WeeklyAgreementView, max: number): Promise<'ok' | 'fechada' | 'cheia'>
  setAgreementState(
    id: string,
    state: WeeklyAgreementState,
    by: TeamPerson,
    at: string,
  ): Promise<WeeklyAgreementView | null>
  learningsOfWeek(weekStart: string): Promise<WeeklyLearningView[]>
  /** Como `addAgreement`, para os aprendizados. */
  addLearning(learning: WeeklyLearningView, max: number): Promise<'ok' | 'fechada' | 'cheia'>
}
