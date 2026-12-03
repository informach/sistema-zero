import { DomainError } from '@sistemazero/core/errors'
import type {
  WeeklyParentReportGamesRequest,
  WeeklyParentReportGamesResponse,
  WeeklyParentReportGamesResult,
} from '@sistemazero/core/hub-subject-report/weekly-parent'

/** Availability is explicit; an unavailable publication source is never an empty collection. */
export type ParentReportGamesSnapshot =
  | Readonly<{ state: 'unavailable' }>
  | Readonly<{ state: 'available'; rows: WeeklyParentReportGamesResult; snapshotHash: string }>
export class ParentReportGamesDependencyUnavailableError extends DomainError {
  readonly code = 'PARENT_REPORT_GAMES_DEPENDENCY_UNAVAILABLE'
  constructor() {
    super('Os jogos deste período estão indisponíveis para o resumo.')
  }
}
export interface ParentReportGamesGateway {
  read(
    request: WeeklyParentReportGamesRequest,
    originalAssertCurrent: () => number,
  ): Promise<{
    response: WeeklyParentReportGamesResponse
    assertCurrent(): number
  }>
}
