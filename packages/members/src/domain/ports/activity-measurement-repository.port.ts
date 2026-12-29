import type { ActivityMeasurementRow } from '@sistemazero/core/activity-attempts'
import type { CurrentActivityLearner } from '../activity-attempts/activity-operation-context'
import type {
  ActivityMeasurementCounter,
  ActivityMeasurementView,
} from '../activity-measurements/measurements'

/** Contadores agregados do Jogo de Treino (sem perfil). Ver `measurementCounters`. */
export interface ActivityMeasurementRepository {
  /** Soma aos contadores do dia (cria a linha na primeira vez). */
  add(
    current: Readonly<{ learner: CurrentActivityLearner; view: ActivityMeasurementView }>,
    counters: readonly ActivityMeasurementCounter[],
  ): Promise<void>
  /** Soma por revisão, variante, etapa e "depois de concluir", desde o dia `since` (inclusive). */
  report(activityId: string, since: string): Promise<readonly ActivityMeasurementRow[]>
}
