import type {
  AddScholarshipBudgetCommand,
  AdjustScholarshipBudgetCommand,
  ApproveScholarshipCommand,
  CreateScholarshipProgramCommand,
  DecideScholarshipCommand,
  FamilyScholarshipView,
  NominateScholarshipCommand,
  ScholarshipAwardAdminView,
  ScholarshipAwardListQuery,
  ScholarshipAwardRestrictedView,
  ScholarshipFinanceSummary,
  ScholarshipHistoryEntry,
  ScholarshipLibraryPage,
  ScholarshipLibraryQuery,
  ScholarshipProgramView,
  TransitionScholarshipProgramCommand,
  UpdateScholarshipProgramCommand,
} from '@sistemazero/core/scholarships'
import type { ResolvedStaffAccessRightsAuthorization } from '@sistemazero/core/staff'

type Actor = Readonly<{ actorUserId: string }>

export type ScholarshipNotificationKind = 'awarded' | 'expiring' | 'renewed' | 'ended'

/** Aviso reivindicado com cerca por `attempts`; o envio acontece fora de qualquer transação. */
export type ClaimedScholarshipNotification = Readonly<{
  id: string
  attempts: number
  kind: ScholarshipNotificationKind
  awardId: string
  periodIndex: number
  /** Snapshot atual na reivindicação; um vencimento de período anterior já foi superado. */
  currentPeriodIndex: number | null
  profileIds: readonly string[]
  programName: string
  periodEndsAt: Date
  renewable: boolean
  /** Família da concessão: o aviso só vai ao responsável desta família. */
  familyId: string
  awardState: ScholarshipAwardAdminView['state']
}>

export type ScholarshipAwardCheck = Readonly<{
  familyId: string
  profileIds: readonly string[]
  requestedBy: string
  state: ScholarshipAwardAdminView['state']
}>

/** Programa, orçamento e concessões canônicos no Members; cada comando é uma transação. */
export interface ScholarshipRepository {
  createProgram(
    input: CreateScholarshipProgramCommand & Actor,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipProgramView>
  updateProgram(
    programId: string,
    input: UpdateScholarshipProgramCommand & Actor,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipProgramView>
  transitionProgram(
    programId: string,
    input: TransitionScholarshipProgramCommand & Actor,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipProgramView>
  addBudget(
    programId: string,
    input: AddScholarshipBudgetCommand & Actor,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipProgramView>
  adjustBudget(
    budgetId: string,
    input: AdjustScholarshipBudgetCommand & Actor,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipProgramView>
  nominate(
    input: NominateScholarshipCommand & Actor & Readonly<{ familyId: string }>,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipAwardAdminView>
  approve(
    awardId: string,
    input: ApproveScholarshipCommand & Actor & Readonly<{ familyId: string }>,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipAwardAdminView>
  reject(
    awardId: string,
    input: DecideScholarshipCommand & Actor,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipAwardAdminView>
  cancel(
    awardId: string,
    input: DecideScholarshipCommand & Actor & Readonly<{ admin: boolean }>,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipAwardAdminView>
  revoke(
    awardId: string,
    input: DecideScholarshipCommand & Actor,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipAwardAdminView>
  renew(
    awardId: string,
    input: DecideScholarshipCommand & Actor,
    authorization: ResolvedStaffAccessRightsAuthorization,
  ): Promise<ScholarshipAwardAdminView>

  awardCheck(awardId: string): Promise<ScholarshipAwardCheck | null>
  programs(): Promise<ScholarshipProgramView[]>
  libraries(query: ScholarshipLibraryQuery): Promise<ScholarshipLibraryPage>
  awards(
    query: ScholarshipAwardListQuery,
    now: Date,
  ): Promise<{ items: ScholarshipAwardAdminView[]; nextCursor: string | null }>
  restricted(awardId: string, now: Date): Promise<ScholarshipAwardRestrictedView | null>
  /** Recibo gravado do mesmo pedido (resposta perdida), sem consultar o Auth; outro pedido conflita. */
  replayed(
    request:
      | Readonly<{ kind: 'award_nominate'; input: NominateScholarshipCommand & Actor }>
      | Readonly<{
          kind: 'award_approve'
          awardId: string
          input: ApproveScholarshipCommand & Actor
        }>
      | Readonly<{ kind: 'award_renew'; awardId: string; input: DecideScholarshipCommand & Actor }>,
  ): Promise<ScholarshipAwardAdminView | null>
  history(awardId: string): Promise<ScholarshipHistoryEntry[]>
  financeSummary(now: Date): Promise<ScholarshipFinanceSummary>
  familyScholarships(familyId: string, now: Date): Promise<FamilyScholarshipView[]>

  endElapsed(now: Date, limit: number): Promise<number>
  queueExpiring(now: Date, limit: number): Promise<number>
  claimNotifications(
    now: Date,
    limit: number,
    leaseMs: number,
  ): Promise<ClaimedScholarshipNotification[]>
  settleNotification(
    claim: Pick<ClaimedScholarshipNotification, 'id' | 'attempts'>,
    outcome:
      | Readonly<{ state: 'sent' | 'skipped' }>
      | Readonly<{ state: 'retry'; nextAttemptAt: Date }>,
    now: Date,
  ): Promise<boolean>
}
