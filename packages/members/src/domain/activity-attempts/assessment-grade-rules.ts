import { obmepItemOf } from '@sistemazero/core/activity-learning'
import {
  ActivityAssessmentGradeNotFoundError,
  ActivityAssessmentGradeNotGradableError,
} from './activity-assessment-grade.errors'

type Json = Record<string, unknown>
const object = (value: unknown): Json | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Json) : null

/** O que a gravação da nota lê, na mesma transação, antes de gravar. */
export interface AssessmentGradeFacts {
  readonly profileId: string
  /** A tentativa travada; null quando não existe. */
  readonly attempt: {
    readonly profileId: string
    readonly state: string
    readonly completed: boolean
  } | null
  /** O modo da variante fixada (`interactionPolicy.mode`). */
  readonly mode: string | null
  /** O passo na variante fixada (o JSON da revisão); null quando não existe. */
  readonly step: unknown
  /** A última `interactive_response` da própria criança no passo. */
  readonly latest: { readonly result: string; readonly payload: unknown } | null
}

/**
 * As conferências da nota do item c, puras: a tentativa é da criança, encerrada e em modo
 * avaliação; o passo é `justification` com família `…:qN:c`; a última resposta foi entregue
 * (`recorded`), não em branco e com texto, desenho ou fala. Lança o erro da primeira que falha.
 */
export function assertAssessmentGradable(facts: AssessmentGradeFacts): void {
  const { attempt } = facts
  if (!attempt || attempt.profileId !== facts.profileId)
    throw new ActivityAssessmentGradeNotFoundError()
  if (attempt.state !== 'completed' || !attempt.completed)
    throw new ActivityAssessmentGradeNotGradableError(
      'A nota fica para depois de a criança entregar a prova.',
    )
  if (facts.mode !== 'assessment')
    throw new ActivityAssessmentGradeNotGradableError('Esta atividade não é uma prova.')
  const step = object(facts.step)
  if (!step) throw new ActivityAssessmentGradeNotFoundError()
  const workspace = object(step.workspace)
  const interaction = object(workspace?.interaction)
  const learning = object(step.learning)
  const family = typeof learning?.problemFamilyKey === 'string' ? learning.problemFamilyKey : null
  if (
    workspace?.kind !== 'interactive' ||
    interaction?.kind !== 'justification' ||
    obmepItemOf(family)?.item !== 'c'
  )
    throw new ActivityAssessmentGradeNotGradableError(
      'Só o item c da 2ª fase, o explicado, recebe a nota.',
    )
  const payload = object(facts.latest?.payload)
  const state = object(payload?.state)
  const answered =
    facts.latest?.result === 'recorded' &&
    payload?.submitted === true &&
    state?.blank !== true &&
    ((typeof state?.answer === 'string' && state.answer.trim() !== '') ||
      object(state?.drawing) !== null ||
      object(state?.voice) !== null)
  if (!answered)
    throw new ActivityAssessmentGradeNotGradableError(
      'Este item ficou em branco: não há resposta para dar a nota.',
    )
}
