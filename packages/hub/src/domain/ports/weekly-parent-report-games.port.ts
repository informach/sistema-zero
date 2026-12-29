import type { HubSubjectSnapshot } from '@sistemazero/core/hub-moderation-delivery'
import type {
  WeeklyParentReportGamesRequest,
  WeeklyParentReportGamesResult,
} from '@sistemazero/core/hub-subject-report/weekly-parent'

/** Capacidade interna somente leitura; não é ator interativo nem licença de conteúdo. */
export type AuthorizedWeeklyParentReportGames = Readonly<{
  request: WeeklyParentReportGamesRequest
  guardianId: string
  subjects: readonly HubSubjectSnapshot[]
  checkedAt: string
  readonly validUntil: string
  assertCurrent(): number
}>
export interface WeeklyParentReportGamesAuthority {
  authorize(request: WeeklyParentReportGamesRequest): Promise<AuthorizedWeeklyParentReportGames>
}
export interface WeeklyParentReportGamesRepository {
  read(authority: AuthorizedWeeklyParentReportGames): Promise<WeeklyParentReportGamesResult>
}
