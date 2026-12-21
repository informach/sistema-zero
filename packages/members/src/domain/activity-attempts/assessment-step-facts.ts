import type { ActivityAssessmentStepFact } from '@sistemazero/core/activity-learning'

/**
 * A parte FIXA de uma questão de avaliação, lida da revisão fixada: o enunciado do critério, a
 * habilidade, a família, as alternativas, a solução e o porquê de cada escolha.
 */
export interface ActivityAssessmentStepTemplate {
  readonly stepId: string
  readonly title: string
  readonly criterion: string | null
  readonly skillKey: string | null
  readonly problemFamilyKey: string | null
  readonly kind: string
  readonly choices: readonly { readonly id: string; readonly label: string }[] | null
  readonly answerId: string | null
  readonly feedbackByChoiceId: Readonly<Record<string, string>> | null
  /** O tipo do engano de cada errada e os erros típicos da numérica (Arquiteto). */
  readonly errorKindByChoiceId?: Readonly<Record<string, string>> | null
  readonly misreads?: readonly { readonly feedback: string; readonly kind?: string | null }[] | null
}

/** A última resposta (salva ou enviada) da etapa, de `participation_evidence`. */
export interface ActivityAssessmentLatestResponse {
  readonly result: string
  readonly submitted: boolean
  readonly choiceId: string | null
  /** O agregado não lê o texto livre da criança: ausente vira ''. */
  readonly summary?: string
  readonly feedback?: string
  /** De `support` da última resposta; ausente em respostas de antes da medição. */
  readonly readAloud?: number | null
  readonly activeSeconds?: number | null
  readonly flagged?: boolean | null
  /** O "conferi" e o relógio à vista (Inventor). */
  readonly checked?: boolean | null
  readonly clockShown?: boolean | null
  /** A nota que a criança se deu no item c (Arquiteto). */
  readonly selfGrade?: number | null
  readonly blank?: boolean | null
  /** Questão de número: o que foi digitado e a devolutiva do sistema. */
  readonly numericAnswer?: string | null
  readonly numericFeedback?: string | null
}

/**
 * Monta os fatos de uma tentativa (os mesmos `ActivityAssessmentStepFact` do relatório da família)
 * a partir das questões da revisão fixada, em ordem, e da última resposta de cada etapa.
 *
 * Função pura. O relatório da família (`DrizzleActivityLearningRepository.assessmentReports`)
 * ainda monta o mesmo fato direto no SQL; quando ele passar a usar este helper, os dois
 * caminhos ficam com uma régua só.
 */
export function assessmentStepFacts(
  steps: readonly ActivityAssessmentStepTemplate[],
  responses: ReadonlyMap<string, ActivityAssessmentLatestResponse>,
): ActivityAssessmentStepFact[] {
  return steps.map(({ stepId, ...step }) => {
    const response = responses.get(stepId)
    return {
      ...step,
      response: response
        ? {
            result: response.result,
            submitted: response.submitted,
            choiceId: response.choiceId,
            summary:
              response.summary ??
              (response.numericAnswer?.trim()
                ? `Resposta registrada: ${response.numericAnswer.trim()}.`
                : ''),
            feedback: response.feedback ?? response.numericFeedback ?? '',
            readAloud: response.readAloud ?? null,
            activeSeconds: response.activeSeconds ?? null,
            flagged: response.flagged ?? null,
            checked: response.checked ?? null,
            clockShown: response.clockShown ?? null,
            selfGrade: response.selfGrade ?? null,
            blank: response.blank ?? null,
          }
        : null,
    }
  })
}
