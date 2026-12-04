import { createWeeklyParentReportGamesAuthority } from '../../infrastructure/gateways/weekly-parent-report-games-authority.gateway'
import type { Database } from '../../infrastructure/persistence/drizzle/db'
import { DrizzleWeeklyParentReportGamesRepository } from '../../infrastructure/persistence/drizzle/weekly-parent-report-games.reader'
import { WeeklyParentReportGamesService } from './weekly-parent-report-games.service'

/** Preparada para DI explícita; ausência de configuração continua recusada pelos transportes. */
export function createWeeklyParentReportGames(options: {
  db: Database
  authBaseUrl?: string
  authInternalToken?: string
  parentReportHmacSecret?: string
  toleranceSeconds: number
  clock: () => Date
}) {
  return {
    service: new WeeklyParentReportGamesService(
      createWeeklyParentReportGamesAuthority({
        baseUrl: options.authBaseUrl,
        internalToken: options.authInternalToken,
        clock: options.clock,
      }),
      new DrizzleWeeklyParentReportGamesRepository(options.db),
    ),
    parentReportHmacSecret: options.parentReportHmacSecret,
    toleranceSeconds: options.toleranceSeconds,
  }
}
