import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type {
  LiveCohort,
  LiveEnrollment,
  LiveOccurrence,
  LiveSession,
} from '@sistemazero/core/live'
import type { LiveOperationWindow } from '../live/live-operation-window'

export interface LiveActor {
  id: string
  accountId: string
  name: string
  staff: boolean
  /** superadmin/admin (not plain staff): cohort edits, access extensions, every cohort's roster. */
  admin?: boolean
  /**
   * Educadora sem papel de equipe interna (papel `professor`): conduz, ajuda ou revisa SÓ as turmas
   * em que está, pelas ações do escopo (`educatorScopes`). Nunca vira `staff`.
   */
  educator?: boolean
  /**
   * Oficinas da escola E-6: as escolas do vínculo de equipe da sessão do app Escola (conta adulta,
   * sem suporte). Sozinho não dá nada: o Members confere, a cada pedido da sala, a delegação de
   * agora no serviço das escolas (`qualifySchoolEducator`).
   */
  schoolStaffInstitutionIds?: string[]
  /** Verified Gateway carrier; the Auth sources still requalify the SID for each protected action. */
  subjectKind?: 'adult_account' | 'learner_profile'
  sessionId?: string
  sessionKind?: 'regular'
  sessionExpiresAt?: string
  support?: boolean
  deliveryActor?: LearningDeliveryActor
}
export interface LiveAccessGrant {
  id: string
  enrollmentId: string
  sessionId: string
  startsAt: string
  endsAt: string
  revokedAt: string | null
}
export interface LiveAuditEntry {
  id: string
  actorId: string
  action: string
  targetId: string
  createdAt: string
}
export interface LiveReplayPosition {
  sessionId: string
  learnerId: string
  accountId: string
  version: number
  positionSeconds: number
}
/** The bounded cohort aggregate is serialized with a database row lock. */
export interface LiveCohortAggregate {
  cohort: LiveCohort
  sessions: LiveSession[]
  occurrences: LiveOccurrence[]
  enrollments: LiveEnrollment[]
  grants: LiveAccessGrant[]
  /** Only new events: repositories append them, never overwrite the audit history. */
  audit: LiveAuditEntry[]
  replayPositions?: LiveReplayPosition[]
}
/** One encounter, by its session or by one of its occurrences. */
export type LiveRoomRef = { sessionId: string } | { occurrenceId: string }
export interface LivePresenceTouch {
  occurrenceId: string
  actorId: string
  accountId: string
  at: Date
  /** The child confirmed her activity (refreshes `activity.reportedAt`). */
  activity?: boolean
}
/** What a room command needs before taking the cohort lock (one indexed read). */
export interface LiveSessionRef {
  cohortId: string
  /** The live course lesson of this encounter (null only in an old script cohort). */
  lessonId: string | null
  occurrenceId: string
}
export interface LiveRepository {
  createCohort(aggregate: LiveCohortAggregate): Promise<void>
  /** Only course cohorts (`courseId`): old script cohorts are archived and ignored. */
  listCohorts(
    query?: LiveCatalogQuery,
    window?: LiveOperationWindow,
  ): Promise<LiveCohortAggregate[]>
  overdueOccurrences(now: Date): Promise<string[]>
  /** Turmas com reserva de compra vencida ainda marcada `held` (até 100). */
  cohortsWithExpiredHolds(now: Date): Promise<string[]>
  /** Turmas abertas vendidas com mínimo que ainda estão formando (até 100). */
  cohortsForming(): Promise<string[]>
  /** Turmas canceladas pela formação desde `since` (até 100), para o funil devolver as compras. */
  cohortsCanceledSince(since: Date): Promise<string[]>
  /** As turmas exclusivas compradas por esta conta (poucas; o comprador vê os lugares). */
  cohortsWithGroupOf(accountId: string): Promise<LiveCohortAggregate[]>
  /**
   * E-7, a ajuda das oficinas da escola no app Escola: as turmas destas escolas (dono
   * `institution`), fora do rascunho, em que a pessoa está entre quem conduz (até 50). Quem pode
   * ver de fato é conferido depois, pelo escopo e pela delegação de agora.
   */
  schoolCohortsTaughtBy(
    institutionIds: readonly string[],
    userId: string,
  ): Promise<LiveCohortAggregate[]>
  /**
   * Oficinas da escola E-5: alguma destas pessoas já conduz um encontro que cruza um destes
   * horários, em outra turma em rascunho ou aberta (de qualquer dono)? Só sim ou não: quem pergunta
   * nunca sabe qual turma ocupa o horário.
   */
  teacherBusy(
    userIds: readonly string[],
    ranges: readonly { startsAt: string; endsAt: string }[],
    excludeCohortId: string,
  ): Promise<boolean>
  findCohort(id: string): Promise<LiveCohortAggregate | null>
  findBySession(id: string): Promise<LiveCohortAggregate | null>
  findByOccurrence(id: string): Promise<LiveCohortAggregate | null>
  findByEnrollment(id: string, window?: LiveOperationWindow): Promise<LiveCohortAggregate | null>
  /** One indexed lookup; lets a mutation lock the cohort without loading it twice. */
  sessionRef(sessionId: string): Promise<LiveSessionRef | null>
  /**
   * The room of ONE encounter, in one consistent read and without a lock: the cohort document,
   * this session, its occurrences, the seats and this session's grants, with presence overlaid.
   * Never the other encounters of the cohort: the room must not grow with them.
   */
  findRoom(ref: LiveRoomRef, window?: LiveOperationWindow): Promise<LiveCohortAggregate | null>
  /**
   * Writes of ONE encounter: the same slice under the cohort row lock (the same lock as every
   * cohort write). Persisting a slice never touches the other encounters.
   */
  roomTransaction<T>(
    ref: LiveRoomRef,
    mutate: (aggregate: LiveCohortAggregate) => T | Promise<T>,
    accountId?: string,
    window?: LiveOperationWindow,
  ): Promise<T>
  /**
   * Presence only (a heartbeat with nothing new): a small row, never the occurrence document.
   * Under the account lock and the deletion fence, like every live write of a family.
   */
  touchPresence(input: LivePresenceTouch): Promise<void>
  readReplayPosition(sessionId: string, learnerId: string, version: number): Promise<number>
  transaction<T>(
    cohortId: string,
    mutate: (aggregate: LiveCohortAggregate) => T | Promise<T>,
    accountId?: string,
    window?: LiveOperationWindow,
  ): Promise<T>
}
export interface LiveCatalogQuery {
  actor: LiveActor
  mode: 'learner' | 'parents' | 'admin'
  cursor?: string
  limit: number
  /** The course platform (Kids × adults), read from the cohort's course summary. */
  audience?: 'adult' | 'kids'
  /**
   * Child/parents: an OPEN cohort is discovery only when its course is one of these (the
   * published live courses). Own seats and assigned teaching are always listed.
   */
  discoverableCourseIds?: string[]
  /** Known profiles independently qualified for manage_consents, never payer-derived. */
  guardedProfileIds?: string[]
  ownAdult?: boolean
}
/** Auth is the authority for family ownership, including a child with no Members activity. */
export interface LiveProfileOwnershipPort {
  assertOwnership(accountId: string, learnerId: string | null): Promise<{ name: string }>
}
