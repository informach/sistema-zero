import type { Logger } from '@sistemazero/core/logging'
import { LearnerBandService } from './application/learner-band/learner-band.service'
import { createNoSchoolClassBandSource } from './infrastructure/gateways/no-school-class-band-source'
import { createProfileAgeBandsHttpGateway } from './infrastructure/gateways/profile-age-bands-http.gateway'
import { createProfileClassBandsHttpGateway } from './infrastructure/gateways/profile-class-bands-http.gateway'
import type { Database, PgClient } from './infrastructure/persistence/drizzle/db'
import { DrizzleLearnerBandSnapshotRepository } from './infrastructure/persistence/drizzle/learner-band.repository'
import { withSessionAdvisoryLock } from './infrastructure/persistence/drizzle/session-advisory-lock'

/** Uma réplica por vez relê os retratos (única no banco compartilhado; ver as outras chaves). */
export const LEARNER_BAND_SWEEP_ADVISORY_LOCK_KEY = '30792292938117763'

/**
 * Trilhas por faixa (T4): a faixa efetiva de quem aprende e a varredura que relê, a cada ciclo, os
 * retratos de antes de hoje (São Paulo). Sem Auth configurado, a faixa pela idade fica
 * indisponível (vale o retrato guardado); sem a borda, não há escola e a faixa segue a idade.
 */
export function createLearnerBands(input: {
  db: Database
  sql?: PgClient
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    GATEWAY_URL?: string
    MEMBERS_HMAC_SECRET?: string
    LEARNER_BAND_SWEEP_INTERVAL_MS: number
    LEARNER_BAND_SWEEP_LIMIT: number
  }>
  clock: () => Date
  logger: Logger
}) {
  const { env, logger } = input
  const service = new LearnerBandService({
    snapshots: new DrizzleLearnerBandSnapshotRepository(input.db),
    ages: createProfileAgeBandsHttpGateway({
      baseUrl: env.AUTH_BASE_URL,
      internalToken: env.AUTH_INTERNAL_TOKEN,
    }),
    classes:
      env.GATEWAY_URL && env.MEMBERS_HMAC_SECRET
        ? createProfileClassBandsHttpGateway({
            gatewayUrl: env.GATEWAY_URL,
            hmacSecret: env.MEMBERS_HMAC_SECRET,
          })
        : createNoSchoolClassBandSource(),
    logger,
    clock: input.clock,
  })
  let timer: ReturnType<typeof setInterval> | null = null
  let cycle: Promise<void> | null = null
  const run = () => {
    if (cycle) return
    const work = async () => {
      const refreshed = await service.refreshStale(env.LEARNER_BAND_SWEEP_LIMIT)
      if (refreshed > 0) logger.info('members.learner_band.swept', { refreshed })
    }
    cycle = (
      input.sql
        ? withSessionAdvisoryLock(input.sql, LEARNER_BAND_SWEEP_ADVISORY_LOCK_KEY, work).then(
            () => {},
          )
        : work()
    )
      .catch((error) =>
        logger.error('members.learner_band.sweep_failed', {
          error: error instanceof Error ? error.name : 'unknown',
        }),
      )
      .finally(() => {
        cycle = null
      })
  }
  return {
    service,
    start() {
      timer = setInterval(run, env.LEARNER_BAND_SWEEP_INTERVAL_MS)
    },
    async stop() {
      if (timer) clearInterval(timer)
      if (cycle) await cycle
    },
  }
}
