import type {
  ActivityMeasurementsCommand,
  ActivityPlayerView,
} from '@sistemazero/core/activity-attempts'
import { ValidationError } from '@sistemazero/core/errors'
import { localDateSaoPaulo } from '../gamification/gamification'

export type ActivityMeasurementView = Pick<ActivityPlayerView, 'attempt' | 'content'> & {
  readonly steps: readonly Pick<ActivityPlayerView['steps'][number], 'stepId' | 'stage'>[]
}

/**
 * Medição agregada do Jogo de Treino (estudo de 04/12/2026): contadores por revisão, variante,
 * etapa, dia e "depois de concluir". Nunca leva o perfil, a tentativa nem a família: a equipe
 * enxerga o desenho da atividade, não a criança.
 */
export type ActivityMeasurementCounter = Readonly<{
  activityId: string
  revisionId: string
  variantId: string
  stepId: string
  stage: ActivityPlayerView['steps'][number]['stage']
  day: string
  afterCompletion: boolean
  rounds: number
  correctRounds: number
  firstTryRounds: number
  seconds: number
  timeReports: number
}>

/**
 * Confere cada item contra a tentativa (a etapa existe na revisão fixada; rodada só numa etapa de
 * jogar) e soma por etapa. A tentativa já foi autorizada por quem chamou.
 */
export function measurementCounters(
  view: ActivityMeasurementView,
  command: ActivityMeasurementsCommand,
  now: Date,
): readonly ActivityMeasurementCounter[] {
  const workspaces = new Map(view.content.steps.map((step) => [step.id, step.workspace.kind]))
  const stages = new Map(view.steps.map((step) => [step.stepId, step.stage]))
  const day = localDateSaoPaulo(now)
  const byStep = new Map<string, ActivityMeasurementCounter>()
  for (const item of command.items) {
    const stage = stages.get(item.stepId)
    const workspace = workspaces.get(item.stepId)
    if (!stage || !workspace) throw new ValidationError('Esta etapa não é desta atividade.')
    if (item.kind === 'round' && workspace !== 'playtest')
      throw new ValidationError('Rodada só se conta na etapa de jogar.')
    if (item.afterCompletion && view.attempt.state !== 'completed')
      throw new ValidationError('Esta atividade ainda não foi concluída.')
    const key = `${item.stepId}:${item.afterCompletion}`
    const current = byStep.get(key) ?? {
      activityId: view.attempt.activityId,
      revisionId: view.attempt.revisionId,
      variantId: view.attempt.variantId,
      stepId: item.stepId,
      stage,
      day,
      afterCompletion: item.afterCompletion,
      rounds: 0,
      correctRounds: 0,
      firstTryRounds: 0,
      seconds: 0,
      timeReports: 0,
    }
    byStep.set(
      key,
      item.kind === 'round'
        ? {
            ...current,
            rounds: current.rounds + 1,
            correctRounds: current.correctRounds + (item.correct ? 1 : 0),
            firstTryRounds: current.firstTryRounds + (item.firstTry ? 1 : 0),
          }
        : {
            ...current,
            seconds: current.seconds + item.seconds,
            timeReports: current.timeReports + 1,
          },
    )
  }
  return [...byStep.values()]
}
