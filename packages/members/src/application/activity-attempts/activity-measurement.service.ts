import {
  ACTIVITY_MEASUREMENT_REPORT_DAYS,
  type ActivityMeasurementReport,
  ActivityMeasurementsCommandSchema,
  type ActivityMeasurementsReceipt,
} from '@sistemazero/core/activity-attempts'
import { ValidationError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { measurementCounters } from '../../domain/activity-measurements/measurements'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import type { ActivityMeasurementRepository } from '../../domain/ports/activity-measurement-repository.port'
import type { ActivityAttemptService, ActivityLearnerInput } from './activity-attempt.service'

/**
 * Medição agregada do Jogo de Treino. A criança grava pela própria tentativa (a mesma conferência
 * de leitura do player: sessão de estudo, dona da tentativa e licença atual); a equipe lê a soma
 * por atividade. Nada daqui decide acesso, conclusão, XP ou certificado.
 */
export class ActivityMeasurementService {
  constructor(
    private readonly deps: {
      attempts: Pick<ActivityAttemptService, 'readForMeasurement'>
      repository: ActivityMeasurementRepository
      clock: () => Date
    },
  ) {}

  async record(
    input: ActivityLearnerInput,
    attemptId: string,
    raw: unknown,
  ): Promise<ActivityMeasurementsReceipt> {
    const parsed = ActivityMeasurementsCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Medição inválida para esta atividade.')
    const current = await this.deps.attempts.readForMeasurement(input, attemptId)
    const counters = measurementCounters(current.view, parsed.data, this.deps.clock())
    await this.deps.repository.add(current, counters)
    current.learner.assertCurrent()
    return { recorded: parsed.data.items.length }
  }

  async report(activityId: string): Promise<ActivityMeasurementReport> {
    const id = IdentityUuidSchema.safeParse(activityId)
    if (!id.success) throw new ValidationError('Atividade inválida.')
    const today = new Date(`${localDateSaoPaulo(this.deps.clock())}T00:00:00Z`)
    today.setUTCDate(today.getUTCDate() - (ACTIVITY_MEASUREMENT_REPORT_DAYS - 1))
    const since = today.toISOString().slice(0, 10)
    return { activityId: id.data, since, rows: await this.deps.repository.report(id.data, since) }
  }
}
