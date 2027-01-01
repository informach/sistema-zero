import { setTimeout as delay } from 'node:timers/promises'
import {
  ACTIVITY_MEASUREMENT_REPORT_DAYS,
  type ActivityMeasurementReport,
  ActivityMeasurementsCommandSchema,
  type ActivityMeasurementsReceipt,
} from '@sistemazero/core/activity-attempts'
import { canonicalJson } from '@sistemazero/core/creations'
import { ValidationError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { ActivityAccessUnavailableError } from '../../domain/activity-library/errors'
import {
  MeasurementConfirmationExpiredError,
  MeasurementPreparationExpiredError,
} from '../../domain/activity-measurements/confirmation'
import { measurementCounters } from '../../domain/activity-measurements/measurements'
import { localDateSaoPaulo } from '../../domain/gamification/gamification'
import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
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
    signal?: AbortSignal,
  ): Promise<ActivityMeasurementsReceipt> {
    const parsed = ActivityMeasurementsCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Medição inválida para esta atividade.')
    // Só repetir leituras. Compartilhar o limite entre a leitura inicial e a eventual
    // confirmação, reservando tempo para o banco dentro dos 15 s da borda.
    const started = performance.now()
    let retries = 0
    const read = async (phase: 'write' | 'confirm') => {
      for (;;) {
        signal?.throwIfAborted()
        try {
          const current = await this.deps.attempts.readForMeasurement(input, attemptId)
          // A auditoria pode deixar só alguns milissegundos para as travas e a soma.
          // Usar a primeira repetição disponível para uma autorização nova, antes de
          // abrir a transação. Nunca estender a anterior nem repetir a soma.
          if (
            phase === 'write' &&
            retries === 0 &&
            performance.now() - started < 10000 &&
            Date.parse(current.learner.validUntil) - this.deps.clock().getTime() < 350
          ) {
            retries++
            continue
          }
          return current
        } catch (error) {
          if (
            !(
              error instanceof LearningIdentityUnavailableError ||
              error instanceof ActivityAccessUnavailableError
            )
          )
            throw error
          const elapsed = performance.now() - started
          // Uma fila de auditoria pode consumir duas janelas consecutivas de 2 s.
          // Não amplificar indisponibilidades imediatas com uma terceira consulta.
          const pause = retries === 0 ? 350 : 1000
          if (retries >= 2 || (retries === 1 && elapsed < 2000) || elapsed + pause >= 10000)
            throw error
          retries++
          await delay(pause, undefined, { signal })
          if (performance.now() - started >= 10000) throw error
        }
      }
    }
    let current = await read('write')
    for (;;) {
      signal?.throwIfAborted()
      const counters = measurementCounters(current.view, parsed.data, this.deps.clock())
      const deadline = Date.parse(current.learner.validUntil)
      let committed = false
      try {
        await this.deps.repository.add(current, counters)
        committed = true
        current.learner.assertCurrent()
        break
      } catch (error) {
        // Só o repositório sabe que o INSERT ainda não começou. Revalidar também
        // o perfil e a revisão antes de preparar a transação novamente.
        const preparing =
          !committed &&
          error instanceof MeasurementPreparationExpiredError &&
          retries < 2 &&
          performance.now() - started < 10000
        // Reconciliar só um COMMIT confirmado. Falha de transporte, rollback e relógio
        // regressivo não são recibos. A segunda leitura não repete o INSERT.
        if (
          !(
            preparing ||
            error instanceof MeasurementConfirmationExpiredError ||
            (committed &&
              error instanceof LearningIdentityUnavailableError &&
              this.deps.clock().getTime() >= deadline)
          )
        )
          throw error
        signal?.throwIfAborted()
        if (preparing) {
          const pause = retries === 0 ? 350 : 1000
          if (performance.now() - started + pause >= 10000) throw error
          retries++
          await delay(pause, undefined, { signal })
          if (performance.now() - started >= 10000) throw error
        }
        const fresh = await read(preparing ? 'write' : 'confirm')
        const original = current.learner.context.scope
        const next = fresh.learner.context.scope
        if (
          canonicalJson(original.actor) !== canonicalJson(next.actor) ||
          canonicalJson(original.identity) !== canonicalJson(next.identity) ||
          original.authorizationVersion !== next.authorizationVersion ||
          original.verifiedActor.familyId !== next.verifiedActor.familyId ||
          current.view.attempt.id !== fresh.view.attempt.id ||
          current.view.attempt.revisionId !== fresh.view.attempt.revisionId ||
          current.view.attempt.variantId !== fresh.view.attempt.variantId
        )
          throw error
        fresh.learner.assertCurrent()
        if (!preparing) break
        current = fresh
      }
    }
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
