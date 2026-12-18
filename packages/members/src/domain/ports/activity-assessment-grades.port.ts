/** O pedido de nota do responsável no item c (já autorizado pelo serviço). */
export interface ActivityAssessmentGradeCommand {
  readonly profileId: string
  readonly attemptId: string
  readonly stepId: string
  readonly points: 0 | 2 | 6 | 10
  /** A conta do responsável que marcou. */
  readonly gradedBy: string
  readonly at: Date
}

/** A janela da autorização do responsável: o prazo e a conferência de que ela ainda vale. */
export interface ActivityAssessmentGradeWindow {
  readonly validUntil: string
  readonly assertCurrent: () => number
}

export interface ActivityAssessmentGradeRow {
  readonly attemptId: string
  readonly stepId: string
  readonly points: number
  readonly gradedAt: Date
}

/**
 * A nota do item c (`activity_assessment_grades`). Grava ou troca a nota numa transação só, depois
 * de conferir: perfil vivo e sem cerca de exclusão, tentativa da criança, encerrada e em modo
 * avaliação, passo `justification` com família `…:qN:c` e a última resposta entregue sem ser em
 * branco. A autorização (`read_progress`) é do serviço, antes desta fronteira.
 */
export interface ActivityAssessmentGradesRepository {
  grade(
    command: ActivityAssessmentGradeCommand,
    window: ActivityAssessmentGradeWindow,
  ): Promise<ActivityAssessmentGradeRow>
}
