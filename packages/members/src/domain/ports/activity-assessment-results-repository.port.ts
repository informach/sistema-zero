import type { ActivityAssessmentStepFact } from '@sistemazero/core/activity-learning'

/** No máximo as 50 revisões mais novas com entrega (o teto do contrato do Core). */
export const ASSESSMENT_RESULTS_MAX_REVISIONS = 50
/** Por revisão, no máximo as 2000 entregas encerradas mais recentes (por `completed_at`). */
export const ASSESSMENT_RESULTS_MAX_DELIVERIES_PER_REVISION = 2_000

/**
 * Uma entrega de avaliação, já como fatos por questão. Sem id de perfil nem de tentativa: só o
 * número da revisão, o estado e o modo (para o serviço reconferir) e as respostas.
 */
export interface ActivityAssessmentDelivery {
  /** Posição da variante na revisão quando há mais de uma. */
  readonly variantNumber?: number
  readonly revisionNumber: number
  readonly state: string
  readonly mode: string
  readonly steps: readonly ActivityAssessmentStepFact[]
}

/** Leitura da equipe para o agregado do simulado (`ActivityAssessmentResultsService`). */
export interface ActivityAssessmentResultsRepository {
  /**
   * Entregas encerradas (`completed`) da atividade cuja variante é de avaliação, da revisão mais
   * nova para a mais antiga e, dentro dela, da mais recente para a mais antiga, respeitando os
   * dois tetos acima.
   */
  deliveries(activityId: string): Promise<readonly ActivityAssessmentDelivery[]>
}
