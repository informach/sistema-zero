import type { Logger } from '@sistemazero/core/logging'
import { LearnerBandService } from './application/learner-band/learner-band.service'
import { UNAVAILABLE_CLASS_BAND_SOURCE } from './domain/ports/learner-band-sources.port'
import { createProfileAgeBandsHttpGateway } from './infrastructure/gateways/profile-age-bands-http.gateway'
import { createProfileClassBandsHttpGateway } from './infrastructure/gateways/profile-class-bands-http.gateway'
import type { Database, PgClient } from './infrastructure/persistence/drizzle/db'
import { DrizzleLearnerBandSnapshotRepository } from './infrastructure/persistence/drizzle/learner-band.repository'
import { withSessionAdvisoryLock } from './infrastructure/persistence/drizzle/session-advisory-lock'

/** Uma réplica por vez relê os retratos (única no banco compartilhado; ver as outras chaves). */
export const LEARNER_BAND_SWEEP_ADVISORY_LOCK_KEY = '30792292938117763'
/** A primeira varredura sai logo depois do boot (o intervalo sozinho esperaria 30 minutos). */
const BOOT_SWEEP_DELAY_MS = 60_000

/**
 * Trilhas por faixa (T4): a faixa efetiva de quem aprende e a varredura que relê os retratos de
 * antes de hoje (São Paulo) e cria os que faltam. Sem o Auth ou sem a borda configurados, a fonte
 * fica indisponível: vale o retrato guardado, e nenhuma faixa é inventada.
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
        : UNAVAILABLE_CLASS_BAND_SOURCE,
    logger,
    clock: input.clock,
  })
  let timer: ReturnType<typeof setInterval> | null = null
  let bootTimer: ReturnType<typeof setTimeout> | null = null
  let cycle: Promise<void> | null = null
  const run = () => {
    if (cycle) return
    const work = async () => {
      const read = await service.sweep(env.LEARNER_BAND_SWEEP_LIMIT)
      if (read > 0) logger.info('members.learner_band.swept', { read })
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
      bootTimer = setTimeout(run, BOOT_SWEEP_DELAY_MS)
    },
    async stop() {
      if (timer) clearInterval(timer)
      if (bootTimer) clearTimeout(bootTimer)
      if (cycle) await cycle
    },
  }
}
