import type { ActivityAssessmentPlanInput } from '@sistemazero/core/activity-learning'

/** O plano gravado da prova do Arquiteto e do Visionário (`activity_assessment_plans`). */
export interface ActivityAssessmentPlanRow {
  readonly attemptId: string
  readonly strategy: string
  readonly goalMinutes: number
  readonly shareProcess: boolean
  /** Visionário: o nível escolhido (null = ainda não escolheu) e o plano do dia (null = toda). */
  readonly shareLevel: string | null
  readonly todaySections: number | null
  /** Realizador, prova olímpica: a calculadora (`on`, `off`); null = ligada. */
  readonly calculator: string | null
  readonly updatedAt: Date
}

/**
 * O plano da prova (Simulado do Arquiteto). A dona da tentativa já foi conferida pelo serviço; o
 * repositório confere de novo, na transação, o perfil vivo, a tentativa dela em modo avaliação e,
 * para a estratégia e a meta, a prova aberta.
 */
export interface ActivityAssessmentPlansRepository {
  read(attemptId: string, profileId: string): Promise<ActivityAssessmentPlanRow | null>
  write(command: {
    readonly attemptId: string
    readonly profileId: string
    readonly input: ActivityAssessmentPlanInput
    readonly at: Date
  }): Promise<ActivityAssessmentPlanRow>
}
