import { randomUUID } from 'node:crypto'
import type { AgeBand } from '@sistemazero/core/age-bands'
import type { CohortCourseSource } from '@sistemazero/core/course/modality'
import { ValidationError } from '@sistemazero/core/errors'
import { TEACHING_ROLES, TEAM_ADMIN_ROLES } from '@sistemazero/core/identity'
import {
  addCalendarDays,
  isLiveDeliveryMode,
  isLiveSaveState,
  LIVE_CANCELED_PURCHASES_DAYS,
  LIVE_CLASSROOM_TURN_MS,
  LIVE_RECORDING_TERMS_VERSION,
  LIVE_SCHOOL_WORKSHOP_CAPACITY,
  LIVE_SEAT_HOLD_DEFAULT_MS,
  type LiveActivityReport,
  type LiveCanceledPurchase,
  type LiveCatalogView,
  type LiveCohort,
  type LiveCohortOffer,
  type LiveCohortOwner,
  type LiveContentPlanChoice,
  type LiveControl,
  type LiveCourseSummary,
  type LiveCreateCohort,
  type LiveEducatorAction,
  type LiveEnrollment,
  type LiveFormationView,
  type LiveGroupHoldView,
  type LiveGroupSlot,
  type LiveGroupWithdrawalCommand,
  type LiveGroupWithdrawalResult,
  type LiveJoinRequest,
  type LiveOccurrence,
  type LiveParticipation,
  type LivePublishedLessonParts,
  type LiveQualificationMatrix,
  type LiveRecordingConsentDecision,
  type LiveRecordingPolicy,
  type LiveRecordingSourceView,
  type LiveRecordingState,
  type LiveRecordingSummary,
  type LiveRecordingVimeo,
  type LiveRoomView,
  type LiveSchoolWorkshopCancel,
  LiveSchoolWorkshopCancelSchema,
  type LiveSchoolWorkshopCommand,
  LiveSchoolWorkshopCommandSchema,
  type LiveSchoolWorkshopResult,
  type LiveSeatPurchase,
  type LiveSession,
  type LiveSessionContentPlan,
  type LiveUpdateCohort,
  lessonAccess,
  liveCapacityIssue,
  liveCohortOccupiedSeats,
  liveCohortSaleIssue,
  liveCohortSaleOf,
  liveContentPlanFor,
  liveContentPlanSectionIds,
  liveContentPlanStale,
  liveDeliveryModeOf,
  liveDeliveryOfSchoolFormat,
  liveDeliveryUsesMedia,
  liveEducatorCan,
  liveEducatorScope,
  liveEducatorScopesIssue,
  liveEnrollmentEvidence,
  liveFormationDecision,
  liveFormationDecisionAt,
  liveFormationSellable,
  liveFormationState,
  liveGroupCurrent,
  liveGroupHoldExpiry,
  liveGroupInvitationDeadline,
  liveGroupRecoveryReasonIssue,
  liveGroupSlotState,
  liveGroupWithdrawalDeadline,
  liveGroupWithdrawalIssue,
  liveIsClassroom,
  liveOccupiedSeats,
  liveOnsiteQualificationIssue,
  liveRecordingGate,
  liveRecordingPolicyIssue,
  liveRecordingPolicyOf,
  liveRecordingPurgeComplete,
  liveRecordingPurgeFailure,
  liveRecordingPurgeStart,
  liveRecordingRetentionEnded,
  liveSeatConfirmation,
  liveSeatHoldCurrent,
  liveSeatHoldExpiry,
  liveSessionAttendance,
  liveTurnActive,
  occurrenceIsOpen,
  sameLiveRecordingPolicy,
  supervisionStatus,
} from '@sistemazero/core/live'
import { LIVE_CHAT_OFF_BY_PARENT_MESSAGE } from '@sistemazero/core/parent-controls'
import {
  liveGroupInvitationIssue,
  liveGroupInvitationMatches,
  liveGroupInvitationToken,
} from '../../domain/live/group-invitation'
import {
  LiveAccessError,
  LiveConflictError,
  LiveNotFoundError,
  LiveUnavailableError,
} from '../../domain/live/live.errors'
import { LIVE_SECTIONS_MAX, liveVimeoRecording } from '../../domain/live/live-course-rules'
import { LiveOperationWindow } from '../../domain/live/live-operation-window'
import { classmatesPresent, presenceStale, sameActivity } from '../../domain/live/presence'
import {
  type LiveRecordingSegmentTime,
  recordingChapters,
} from '../../domain/live/recording-chapters'
import { schoolWorkshopCohortId } from '../../domain/live/school-workshop-cohort-id'
import type { AuthGateway } from '../../domain/ports/auth-gateway.port'
import type { CurrentLearningActorAuthority } from '../../domain/ports/current-learning-actor-authority.port'
import type {
  LiveCoursePort,
  LiveCourseRecord,
  LiveStudioBlockRecord,
} from '../../domain/ports/live-course.port'
import type {
  LiveAccessGrant,
  LiveActor,
  LiveCohortAggregate,
  LiveProfileOwnershipPort,
  LiveRepository,
} from '../../domain/ports/live-repository.port'
import type { LiveRewardsPort } from '../../domain/ports/live-rewards.port'
import type { SchoolWorkshopAuthoritySource } from '../../domain/ports/school-workshop-authority.port'
import type { LiveParentAuthority } from './live-parent-authority'
import { PublicLiveIdentities } from './public-live-identities'

export interface LiveContext {
  aggregate: LiveCohortAggregate
  session: LiveSession
  occurrence: LiveOccurrence
  enrollment: LiveEnrollment | null
  grant: LiveAccessGrant | null
  role: 'teacher' | 'learner'
}
export interface LiveServiceOptions {
  parentAuthority?: LiveParentAuthority
  currentActors?: CurrentLearningActorAuthority
  publicIdentities?: Pick<AuthGateway, 'getProfileNames'>
  onIdentityError?: (error: unknown) => void
  /** Enabled only after actual media + supervision rehearsal, never inferred from credentials. */
  mediaReady?: boolean
  /** Revoke SFU/resources and writer leases immediately after a durable permission change. */
  onPermissionsChanged?: (occurrenceId: string) => Promise<void>
  /** The live courses (cohorts, catalog, the published lesson parts). Without it: no cohorts. */
  courses?: LiveCoursePort
  /**
   * As chaves dos pais da criança nas oficinas (voz e chat; proposta Família, Etapa 4, decisão
   * preservada 19). Ausente = sem restrição (a equipe e o adulto nunca consultam).
   */
  parentControls?: {
    liveControls(learnerId: string): Promise<{ voice: boolean; chat: boolean }>
  }
  /**
   * A matriz de qualificação da fonte (ferramenta × tablet; Etapa 4, decisão preservada 6). A turma
   * presencial só nasce com as ferramentas usadas qualificadas no tablet. Ausente = sem conferência.
   */
  qualification?: { forCourse(courseId: string): Promise<LiveQualificationMatrix> }
  /**
   * Oficinas da escola E-5: as escolas em que o perfil tem a vaga agora (a fonte da escola). Sem
   * ela, a turma da escola não nasce.
   */
  schoolSeats?: { seatInstitutions(profileId: string, now: Date): Promise<string[]> }
  /**
   * Oficinas da escola E-6: a delegação de agora no serviço das escolas. Sem ela, ninguém do app
   * Escola conduz (a sessão sozinha não basta).
   */
  schoolAuthority?: SchoolWorkshopAuthoritySource
  /**
   * Achievements and missions when a child is received in a `live` encounter. Best effort,
   * outside the transaction: a failure never undoes nor fails the teacher's command.
   */
  liveRewards?: LiveRewardsPort
  onRewardsError?: (error: unknown) => void
  /** The segment timeline the recorder confirmed (chapters are computed on publication). */
  recordingTimeline?: (occurrenceId: string) => Promise<LiveRecordingSegmentTime[] | null>
  /**
   * The REAL bucket where the recorder writes the MP4 (`R2_BUCKET` of the recorder). The Admin
   * signs the temporary URL with its own credentials. Without it, the source is unavailable.
   */
  recordingBucket?: string
}
/** Media authorization computed from one cohort snapshot (one load, many publishers). */
export interface LiveMediaAuthorization {
  role: 'teacher' | 'learner'
  actorId: string
  accountId: string
  sessionId: string
  occurrenceId: string
  roomVersion: number
  participation: LiveParticipation | null
  occurrence: LiveOccurrence
  cohort: LiveCohort
  /** First name shown on the classmates' tiles. */
  displayName: string
}
export type LiveMediaPublisherResult =
  | { ok: true; access: LiveMediaAuthorization }
  | { ok: false; error: unknown }

/** The teacher may open the reception 15 min early; the child may enter it in the same window. */
export const LIVE_LOBBY_EARLY_MS = 15 * 60_000
/** State transitions are the only commands that still check the room version. */
const TRANSITIONS = new Set<LiveControl['kind']>(['start', 'end', 'open-lobby', 'cancel'])
/** Voice and camera controls: the onsite encounter has no broadcast to control. */
const ONSITE_REFUSED_CONTROLS = new Set<LiveControl['kind']>([
  'speaking-mode',
  'grant-turn',
  'revoke-turn',
  'lower-hands',
  'mute',
  'lock-microphone',
  'unlock-microphone',
  'lock-camera',
  'unlock-camera',
])

const firstName = (name: string) => name.trim().split(/\s+/)[0]?.slice(0, 50) || 'Criador'
/** A recording the child can watch: the platform file or the video already ready on Vimeo. */
const watchable = (recording: LiveOccurrence['recording']) =>
  recording.storageKey !== null || recording.vimeo?.status === 'ready'
/**
 * Past the retention of the cohort's recording policy, the replay is gone for everyone; the files
 * are then deleted by the purge cycle of `OwnRecordingProvider` (`recordRecordingPurge`). A
 * recording without `retainUntil` predates the policy.
 */
const recordingExpired = (recording: LiveOccurrence['recording'], now: number) =>
  !recording.policySnapshot ||
  !recording.retainUntil ||
  !Number.isFinite(Date.parse(recording.retainUntil)) ||
  recording.retainUntil !== recording.policySnapshot.retainUntil ||
  Date.parse(recording.retainUntil) <= now
/** Quem fica na trilha de auditoria pelas reservas e confirmações vindas da compra. */
const COMMERCE_ACTOR: LiveActor = {
  id: '00000000-0000-4000-8000-00000000c0de',
  accountId: '00000000-0000-4000-8000-00000000c0de',
  name: 'Compra',
  staff: false,
}
/** O encontro de cada aula da turma, na ordem (a sala do professor da escola abre por ele). */
/** E-7: o que a ajuda das oficinas da escola precisa de uma turma (encontros e crianças). */
export interface LiveSchoolHelpCohort {
  cohortId: string
  institutionId: string
  title: string
  occurrenceIds: string[]
  /** O nome de cada criança da turma pelo perfil (vagas de agora e de antes). */
  learners: Record<string, string>
}

function schoolHelpCohort(aggregate: LiveCohortAggregate): LiveSchoolHelpCohort {
  const learners: Record<string, string> = {}
  for (const enrollment of aggregate.enrollments)
    if (enrollment.learnerId) learners[enrollment.learnerId] = enrollment.learnerName
  return {
    cohortId: aggregate.cohort.id,
    institutionId: aggregate.cohort.owner?.institutionId ?? '',
    title: aggregate.cohort.title,
    occurrenceIds: aggregate.occurrences.map((occurrence) => occurrence.id),
    learners,
  }
}

const sessionsOf = (aggregate: LiveCohortAggregate) =>
  [...aggregate.sessions]
    .sort((a, b) => a.order - b.order)
    .map((session) => ({ lessonId: session.lessonId ?? '', sessionId: session.id }))
/** Quem age nas turmas da escola: o serviço das escolas (S2S), nunca uma pessoa. */
const SCHOOL_ACTOR: LiveActor = {
  id: '00000000-0000-4000-8000-0000000e5c01',
  accountId: '00000000-0000-4000-8000-0000000e5c01',
  name: 'Escola',
  staff: false,
}
/** A turma da escola: o fuso da agenda e os dias de acesso de cada encontro. */
const SCHOOL_WORKSHOP_TIME_ZONE = 'America/Sao_Paulo'
const SCHOOL_WORKSHOP_ACCESS_DAYS = 30
/** A delegação de agora fica guardada por 5 s (a meta de revogação da proposta técnica 08). */
const SCHOOL_AUTHORITY_CACHE_MS = 5_000
/** Pessoa da equipe interna, ou educadora com escopo por turma (Etapa 4, decisão 11). */
const isLiveTeam = (actor: LiveActor) => actor.staff || actor.educator === true
const recordingPublished = (aggregate: LiveCohortAggregate, sessionId: string, now: number) =>
  aggregate.occurrences.some(
    (item) =>
      item.sessionId === sessionId &&
      item.recording.published &&
      item.recording.state === 'ready' &&
      watchable(item.recording) &&
      !recordingExpired(item.recording, now),
  )
/** A strict copy of the policy (never extra keys from a stored document). */
const policyCopy = (policy: LiveRecordingPolicy): LiveRecordingPolicy => ({
  purpose: policy.purpose,
  retentionDays: policy.retentionDays,
})
const summary = (
  { plan, ...session }: LiveSession,
  now: number,
  occurrence?: LiveOccurrence,
  aggregate?: LiveCohortAggregate,
  titles?: Map<string, string>,
) => ({
  ...session,
  // The lesson title of the live course (fresh in the catalog); the creation snapshot otherwise.
  title: (session.lessonId && titles?.get(session.lessonId)) || plan.title,
  occurrenceStartsAt: occurrence?.startsAt ?? session.startsAt,
  occurrenceEndsAt: occurrence?.endsAt ?? session.endsAt,
  ...(occurrence ? { occurrenceState: occurrence.state } : {}),
  ...(aggregate ? { recordingPublished: recordingPublished(aggregate, session.id, now) } : {}),
})
const sessionSummaries = (
  aggregate: LiveCohortAggregate,
  now: number,
  titles?: Map<string, string>,
) => {
  // "encontro N de M" (Mesa da família, lote 4): a posição pela ordem dos encontros da turma.
  const ordered = [...aggregate.sessions].sort((a, b) => a.order - b.order)
  return aggregate.sessions.map((session) => ({
    ...summary(
      session,
      now,
      aggregate.occurrences.find((occurrence) => occurrence.id === session.occurrenceId),
      aggregate,
      titles,
    ),
    encounterNumber: ordered.indexOf(session) + 1,
    encounterCount: ordered.length,
  }))
}
const courseSummary = ({
  status: _status,
  modality: _modality,
  cohortSource,
  ...course
}: LiveCourseRecord): LiveCourseSummary =>
  cohortSource === 'recorded' ? { ...course, cohortSource } : course
const recordingSummary = (item: LiveOccurrence): LiveRecordingSummary => {
  const { storageKey: _key, ...recording } = item.recording
  return { occurrenceId: item.id, startsAt: item.startsAt, recording }
}
/** Section ids of the published lesson stay cached briefly: heartbeats validate against them. */
const SECTIONS_CACHE_MS = 30_000
const SECTIONS_CACHE_LIMIT = 500
const UUID = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
interface RewardCandidate {
  learnerId: string
  accountId: string
  occurrenceId: string
  courseId: string
  audience: 'adult' | 'kids'
}
const validDate = (value: string) => {
  const time = Date.parse(value)
  if (!Number.isFinite(time)) throw new ValidationError('Data inválida.')
  return time
}
const text = (value: string, max: number) => {
  const result = value.trim()
  if (!result || result.length > max) throw new ValidationError('Texto vazio ou muito longo.')
  return result
}
const sameName = (left: string, right: string) =>
  left.trim().toLocaleLowerCase('pt-BR') === right.trim().toLocaleLowerCase('pt-BR')
/** A pending reservation repeated within this window is the same click, not a second seat. */
const PENDING_ENROLLMENT_IDEMPOTENCY_MS = 10 * 60_000

/**
 * The lessons of a new cohort, one per encounter. Live course: every published lesson in the
 * course order (an explicit `lessonId` must match its position). Recorded course marked for
 * cohorts: each encounter names its lesson, a subset of the published ones in increasing course
 * order, never repeated.
 */
function cohortEncounterLessons(
  course: Pick<LiveCourseRecord, 'lessons'>,
  source: CohortCourseSource,
  schedule: LiveCreateCohort['schedule'],
): { id: string; title: string }[] {
  if (source === 'live') {
    if (schedule.length !== course.lessons.length)
      throw new ValidationError('Agende uma data para cada aula publicada do curso.')
    if (
      schedule.some((item, order) => item.lessonId && item.lessonId !== course.lessons[order]?.id)
    )
      throw new ValidationError('No curso ao vivo, cada encontro é a aula daquela posição.')
    return course.lessons
  }
  const order = course.lessons.map((lesson) => lesson.id)
  const positions = schedule.map((item) => (item.lessonId ? order.indexOf(item.lessonId) : -1))
  if (positions.some((position) => position < 0))
    throw new ValidationError('Escolha, para cada encontro, uma aula publicada deste curso.')
  if (positions.some((position, i) => i > 0 && position <= (positions[i - 1] ?? -1)))
    throw new ValidationError('Os encontros seguem a ordem das aulas do curso, sem repetir aula.')
  return positions.map((position) => course.lessons[position]!)
}

function validTeachers(teacherIds: string[]) {
  if (
    !Array.isArray(teacherIds) ||
    !teacherIds.length ||
    teacherIds.length > 4 ||
    new Set(teacherIds).size !== teacherIds.length
  )
    throw new ValidationError('Informe de uma a quatro professoras responsáveis, sem repetir.')
  return [...teacherIds]
}
/** Only names of assigned teachers survive; a stale name never outlives the assignment. */
function teacherNamesFor(
  teacherIds: string[],
  names: Record<string, string> | undefined,
): Record<string, string> | undefined {
  if (names === undefined) return undefined
  if (typeof names !== 'object' || names === null || Array.isArray(names))
    throw new ValidationError('Nomes das professoras inválidos.')
  const result: Record<string, string> = {}
  for (const id of teacherIds) {
    const raw = names[id]
    if (raw === undefined) continue
    if (typeof raw !== 'string' || !raw.trim() || raw.trim().length > 80)
      throw new ValidationError('O nome de cada professora precisa ter de 1 a 80 caracteres.')
    result[id] = raw.trim()
  }
  return result
}

/** Commercial lesson grants and operational calls are independent state machines. */
/** Quem reservou a turma inteira e não pagou espera isto para reservá-la de novo. */
const GROUP_HOLD_COOLDOWN_MS = 24 * 60 * 60_000

/**
 * A turma como famílias, crianças e educadoras a veem: sem o grupo da turma exclusiva (a conta de
 * quem comprou, o pedido, os convites e os lugares são só do comprador e da equipe).
 */
export function publicLiveCohort(cohort: LiveCohort): LiveCohort {
  if (!cohort.group) return cohort
  const { group: _group, ...rest } = cohort
  return rest
}

/** A vaga como a família a vê: sem os dados internos da compra (pedido e componente). */
export function publicLiveEnrollment(enrollment: LiveEnrollment): LiveEnrollment {
  if (!enrollment.purchase) return enrollment
  const { purchase: _purchase, ...rest } = enrollment
  return rest
}

export class LiveService {
  constructor(
    private readonly repository: LiveRepository,
    private readonly clock: () => Date,
    private readonly profiles: LiveProfileOwnershipPort,
    private readonly options: LiveServiceOptions = {},
    private readonly id: () => string = randomUUID,
  ) {
    this.publicIdentities = new PublicLiveIdentities(
      options.publicIdentities,
      options.onIdentityError,
    )
  }

  private readonly publicIdentities: PublicLiveIdentities

  private lastHoldSweep = Number.NEGATIVE_INFINITY
  private readonly sectionsCache = new Map<
    string,
    { until: number; lesson: LivePublishedLessonParts | null }
  >()

  private requireStaff(actor: LiveActor) {
    if (!actor.staff) throw new LiveAccessError('Acesso da equipe necessário.')
  }
  /** Equipe interna ou educadora (sem papel global): o que vale é o escopo da turma. */
  private requireTeam(actor: LiveActor) {
    if (!isLiveTeam(actor)) throw new LiveAccessError('Acesso da equipe necessário.')
  }
  private requireAdmin(actor: LiveActor) {
    if (!actor.staff || actor.admin !== true)
      throw new LiveAccessError('Esta ação é exclusiva da administração.')
  }
  private audit(
    aggregate: LiveCohortAggregate,
    actor: LiveActor,
    action: string,
    targetId: string,
  ) {
    aggregate.audit.push({
      id: this.id(),
      actorId: actor.id,
      action,
      targetId,
      createdAt: this.clock().toISOString(),
    })
  }

  private requireCourses(): LiveCoursePort {
    if (!this.options.courses)
      throw new LiveUnavailableError('Os cursos ao vivo ainda não estão configurados.')
    return this.options.courses
  }

  /**
   * The parts of the PUBLISHED lesson, in order. `fresh` skips the short cache (start and
   * open-section read the lesson as it is now); heartbeats use the cache. Null = no published
   * lesson (unpublished, deleted, or no course port).
   */
  private async publishedSections(lessonId: string, fresh = false): Promise<string[] | null> {
    return (await this.publishedLesson(lessonId, fresh))?.sections.map((part) => part.id) ?? null
  }

  /** The published lesson as it is now (revision and parts with titles); null = not published. */
  private async publishedLesson(
    lessonId: string,
    fresh = false,
  ): Promise<LivePublishedLessonParts | null> {
    const now = this.clock().getTime()
    const cached = this.sectionsCache.get(lessonId)
    if (!fresh && cached && cached.until > now) return cached.lesson
    const record = await this.options.courses?.lessonSections(lessonId)
    const lesson: LivePublishedLessonParts | null = record?.published
      ? {
          lessonId: record.lessonId,
          structureRevision: record.structureRevision ?? null,
          sections: record.sectionIds.map((id, index) => ({
            id,
            title: record.sectionTitles?.[index]?.trim() || `Parte ${index + 1}`,
          })),
        }
      : null
    if (this.sectionsCache.size >= SECTIONS_CACHE_LIMIT)
      for (const [key, value] of this.sectionsCache)
        if (value.until <= now) this.sectionsCache.delete(key)
    if (this.sectionsCache.size >= SECTIONS_CACHE_LIMIT) this.sectionsCache.clear()
    this.sectionsCache.set(lessonId, { until: now + SECTIONS_CACHE_MS, lesson })
    return lesson
  }

  /**
   * The parts this encounter gives: the pinned content plan; an old cohort without a plan follows
   * the published lesson (fresh or cached, as before).
   */
  private async sessionSections(
    session: Pick<LiveSession, 'lessonId' | 'contentPlan'>,
    fresh = false,
  ): Promise<string[] | null> {
    if (session.contentPlan) return liveContentPlanSectionIds(session.contentPlan)
    return session.lessonId ? this.publishedSections(session.lessonId, fresh) : null
  }

  /** Pins the plan of one encounter on the lesson as it is published now. */
  private async pinContentPlan(
    lessonId: string,
    choice: readonly LiveContentPlanChoice[] | null | undefined,
  ): Promise<LiveSessionContentPlan> {
    const published = await this.publishedLesson(lessonId, true)
    if (!published)
      throw new ValidationError('Publique a aula antes de montar o plano do encontro.')
    const result = liveContentPlanFor(published, choice, this.clock().toISOString())
    if (!result.ok) throw new ValidationError(result.issue)
    return result.plan
  }

  /**
   * A cohort of a LIVE course: one encounter per PUBLISHED lesson, in the course order. A cohort
   * of a RECORDED course marked "pode ser usado em turma ao vivo" (08/12/2026): each encounter
   * names its lesson, a subset of the published ones in increasing course order; the seat then
   * opens only those lessons. The course summary is kept in the cohort (lists, platform filter,
   * the room's lesson address).
   */
  async createCohort(actor: LiveActor, courseId: string, input: LiveCreateCohort) {
    this.requireStaff(actor)
    const course = await this.requireCourses().findCourse(courseId)
    if (!course) throw new LiveNotFoundError()
    const courseSource = course.cohortSource
    if (!courseSource)
      throw new ValidationError(
        'Este curso é gravado e não está marcado para turma. Marque "Pode ser usado em turma ao vivo" no curso.',
      )
    if (course.status === 'archived') throw new LiveConflictError('Este curso está arquivado.')
    if (!course.lessons.length)
      throw new ValidationError('Publique as aulas do curso antes de criar a turma.')
    const encounterLessons = cohortEncounterLessons(course, courseSource, input.schedule)
    if (encounterLessons.length > 24)
      throw new ValidationError('Uma turma tem até 24 encontros: o curso tem aulas demais.')
    const deliveryMode = input.deliveryMode ?? 'online_live'
    if (!isLiveDeliveryMode(deliveryMode))
      throw new ValidationError('Escolha se a turma é online ao vivo ou presencial.')
    const capacityIssue = liveCapacityIssue(deliveryMode, input.capacity)
    if (capacityIssue) throw new ValidationError(capacityIssue)
    // Presencial é tablet primeiro: as ferramentas do curso precisam estar qualificadas nele.
    if (!liveDeliveryUsesMedia(deliveryMode) && this.options.qualification) {
      const issue = liveOnsiteQualificationIssue(
        await this.options.qualification.forCourse(course.id),
      )
      if (issue) throw new LiveConflictError(issue)
    }
    const recordingPolicy = this.recordingPolicyInput(deliveryMode, input.recordingPolicy)
    const sale = input.sale ?? null
    if (sale) {
      const saleIssue = liveCohortSaleIssue(sale)
      if (saleIssue) throw new ValidationError(saleIssue)
    }
    const teacherIds = validTeachers(input.teacherIds)
    const teacherNames = teacherNamesFor(teacherIds, input.teacherNames)
    // The content plan of each encounter is pinned now: a later publication of the lesson never
    // changes a cohort silently (decisão preservada 3).
    const contentPlans: LiveSessionContentPlan[] = []
    for (const [order, lesson] of encounterLessons.entries())
      contentPlans.push(await this.pinContentPlan(lesson.id, input.schedule[order]?.parts))
    const cohort: LiveCohort = {
      id: this.id(),
      // A course cohort has no script; the field stays for the old contract.
      programId: '',
      courseId: course.id,
      course: { id: course.id, slug: course.slug, title: course.title, audience: course.audience },
      // Absent = live (every cohort before 08/12/2026); the readers default to it.
      ...(courseSource === 'recorded' ? { courseSource } : {}),
      title: text(input.title, 160),
      timeZone: input.timeZone,
      deliveryMode,
      // Off by default: only an online cohort with a policy chosen by the team records.
      ...(recordingPolicy ? { recordingPolicy } : {}),
      // A venda às famílias (preço por encontro); sem ela, só a equipe inscreve.
      ...(sale ? { sale: liveCohortSaleOf(sale) } : {}),
      capacity: input.capacity,
      accessDays: input.accessDays,
      teacherIds,
      ...(teacherNames ? { teacherNames } : {}),
      status: 'draft',
      createdAt: this.clock().toISOString(),
    }
    const occurrences: LiveOccurrence[] = []
    const sessions = input.schedule.map((interval, order): LiveSession => {
      const start = validDate(interval.startsAt)
      const end = validDate(interval.endsAt)
      if (end - start < 60_000 || end - start > 4 * 3_600_000)
        throw new ValidationError('Cada encontro precisa durar entre um minuto e quatro horas.')
      const previous = input.schedule[order - 1]
      if (previous && start < validDate(previous.endsAt))
        throw new ValidationError('Os encontros da turma não podem se sobrepor.')
      const sessionId = this.id()
      const occurrence = this.newOccurrence(
        sessionId,
        new Date(start).toISOString(),
        new Date(end).toISOString(),
      )
      occurrences.push(occurrence)
      let accessEndsAt: string
      try {
        accessEndsAt = addCalendarDays(interval.startsAt, input.accessDays, input.timeZone)
      } catch {
        throw new ValidationError('Confira o fuso, a duração do acesso e as datas da turma.')
      }
      const lesson = encounterLessons[order]!
      return {
        id: sessionId,
        cohortId: cohort.id,
        order,
        lessonId: lesson.id,
        // The old script field stays typed; only the title is read (as a fallback).
        plan: { title: lesson.title, instructions: '', starterProjectId: null, materials: [] },
        contentPlan: contentPlans[order]!,
        startsAt: occurrence.startsAt,
        endsAt: occurrence.endsAt,
        accessEndsAt,
        occurrenceId: occurrence.id,
      }
    })
    const aggregate: LiveCohortAggregate = {
      cohort,
      sessions,
      occurrences,
      enrollments: [],
      grants: [],
      audit: [],
    }
    this.audit(aggregate, actor, 'cohort.created', cohort.id)
    await this.repository.createCohort(aggregate)
    return { cohort, sessions }
  }

  // ── Oficinas da escola (E-5): a turma da agenda da escola ──────────────────────────────────

  /**
   * Materializa a agenda da escola numa turma do live, por comando idempotente do serviço das
   * escolas (S2S). A turma é derivada da primeira agenda da cadeia: o mesmo comando devolve a mesma
   * turma; uma versão nova da agenda (reagendamento) refaz as datas, quem conduz e os alunos da
   * MESMA turma, antes do primeiro encontro. Quem conduz não pode estar em outro encontro no
   * horário (em qualquer turma, de qualquer dono), e a resposta não diz qual. Só entra quem tem a
   * vaga da escola; quem não tem volta em `excluded`, para a coordenação, sem cobrar a família.
   */
  async materializeSchoolWorkshop(
    input: LiveSchoolWorkshopCommand,
  ): Promise<LiveSchoolWorkshopResult> {
    const command = LiveSchoolWorkshopCommandSchema.parse(input)
    const seats = this.options.schoolSeats
    if (!seats) throw new LiveUnavailableError()
    const cohortId = schoolWorkshopCohortId(command.institutionId, command.rootScheduleId)
    const existing = await this.repository.findCohort(cohortId)
    if (
      existing?.cohort.owner?.institutionId &&
      existing.cohort.owner.institutionId !== command.institutionId
    )
      return { kind: 'refused', reason: 'Esta agenda não é desta escola.' }
    const course = await this.requireCourses().findCourse(command.courseId)
    if (course?.modality !== 'live' || course.status !== 'published' || course.audience !== 'kids')
      return { kind: 'refused', reason: 'O curso desta oficina não está mais disponível.' }
    const order = course.lessons.map((lesson) => lesson.id)
    const positions = command.encounters.map((encounter) => order.indexOf(encounter.lessonId))
    if (
      positions.some(
        (position, i) => position < 0 || (i > 0 && position <= (positions[i - 1] ?? 0)),
      )
    )
      return { kind: 'refused', reason: 'As aulas da oficina não são mais as do curso publicado.' }
    const conductorIds = command.conductors.map((conductor) => conductor.userId)
    if (await this.repository.teacherBusy(conductorIds, command.encounters, cohortId))
      return {
        kind: 'refused',
        reason: 'Uma das pessoas que conduzem já tem outro compromisso neste horário.',
      }
    const now = this.clock()
    const covered: { profileId: string; name: string }[] = []
    const excluded: { profileId: string; reason: 'sem_vaga' }[] = []
    for (const participant of command.participants) {
      const institutions = await seats.seatInstitutions(participant.profileId, now)
      if (institutions.includes(command.institutionId)) covered.push(participant)
      else excluded.push({ profileId: participant.profileId, reason: 'sem_vaga' })
    }
    const plans: LiveSessionContentPlan[] = []
    for (const encounter of command.encounters)
      plans.push(await this.pinContentPlan(encounter.lessonId, null))
    const owner: LiveCohortOwner = {
      kind: 'institution',
      institutionId: command.institutionId,
      classId: command.classId,
      offeringId: command.offeringId,
      rootScheduleId: command.rootScheduleId,
      scheduleId: command.scheduleId,
      scheduleVersion: command.scheduleVersion,
      format: command.format,
    }
    const lastEnd = Math.max(...command.encounters.map((encounter) => validDate(encounter.endsAt)))
    const accessUntil = (startsAt: string) =>
      addCalendarDays(startsAt, SCHOOL_WORKSHOP_ACCESS_DAYS, SCHOOL_WORKSHOP_TIME_ZONE)
    const scopes = Object.fromEntries(
      command.conductors.map((conductor) => [
        conductor.userId,
        {
          role: conductor.role,
          actions: [...conductor.actions],
          // Quem conduz vale até o fim do acesso do último encontro (a revisão vem depois dele).
          validUntil: accessUntil(new Date(lastEnd).toISOString()),
        },
      ]),
    )
    const names = Object.fromEntries(
      command.conductors
        .filter((conductor) => conductor.name)
        .map((conductor) => [conductor.userId, conductor.name]),
    )
    const enroll = (
      aggregate: LiveCohortAggregate,
      participant: { profileId: string; name: string },
    ) => {
      const enrollment: LiveEnrollment = {
        id: this.id(),
        cohortId,
        // A vaga é da escola: a "conta" desta matrícula é a escola.
        accountId: command.institutionId,
        learnerId: participant.profileId,
        learnerName: participant.name,
        status: 'active',
        source: 'institution',
        createdAt: now.toISOString(),
      }
      aggregate.enrollments.push(enrollment)
      for (const session of aggregate.sessions)
        aggregate.grants.push({
          id: this.id(),
          enrollmentId: enrollment.id,
          sessionId: session.id,
          startsAt: session.startsAt,
          endsAt: session.accessEndsAt,
          revokedAt: null,
        })
    }

    // E-8: a gravação pedida pela escola, só no online e só com a autorização de cada família.
    const schoolRecording = this.recordingPolicyInput(
      liveDeliveryOfSchoolFormat(command.format),
      command.recordingPolicy,
    )
    if (!existing) {
      const deliveryMode = liveDeliveryOfSchoolFormat(command.format)
      const cohort: LiveCohort = {
        id: cohortId,
        programId: '',
        courseId: course.id,
        course: {
          id: course.id,
          slug: course.slug,
          title: course.title,
          audience: course.audience,
        },
        title: command.title,
        timeZone: SCHOOL_WORKSHOP_TIME_ZONE,
        deliveryMode,
        capacity: LIVE_SCHOOL_WORKSHOP_CAPACITY[command.format],
        accessDays: SCHOOL_WORKSHOP_ACCESS_DAYS,
        teacherIds: conductorIds,
        ...(Object.keys(names).length ? { teacherNames: names } : {}),
        educatorScopes: scopes,
        owner,
        ...(schoolRecording ? { recordingPolicy: schoolRecording } : {}),
        status: 'open',
        createdAt: now.toISOString(),
      }
      const occurrences: LiveOccurrence[] = []
      const sessions = command.encounters.map((encounter, index): LiveSession => {
        const sessionId = this.id()
        const occurrence = this.newOccurrence(
          sessionId,
          new Date(validDate(encounter.startsAt)).toISOString(),
          new Date(validDate(encounter.endsAt)).toISOString(),
        )
        occurrences.push(occurrence)
        const lesson = course.lessons[order.indexOf(encounter.lessonId)]!
        return {
          id: sessionId,
          cohortId,
          order: index,
          lessonId: lesson.id,
          plan: { title: lesson.title, instructions: '', starterProjectId: null, materials: [] },
          contentPlan: plans[index]!,
          startsAt: occurrence.startsAt,
          endsAt: occurrence.endsAt,
          accessEndsAt: accessUntil(occurrence.startsAt),
          occurrenceId: occurrence.id,
        }
      })
      const aggregate: LiveCohortAggregate = {
        cohort,
        sessions,
        occurrences,
        enrollments: [],
        grants: [],
        audit: [],
      }
      for (const participant of covered) enroll(aggregate, participant)
      this.audit(aggregate, SCHOOL_ACTOR, 'cohort.materialized-from-school', command.scheduleId)
      await this.repository.createCohort(aggregate)
      return { kind: 'materialized', cohortId, excluded, sessions: sessionsOf(aggregate) }
    }

    const result = await this.repository.transaction(
      cohortId,
      (aggregate): LiveSchoolWorkshopResult => {
        const current = aggregate.cohort.owner
        if (current?.kind !== 'institution')
          return { kind: 'refused', reason: 'Esta turma não é da escola.' }
        if (current.scheduleId === command.scheduleId)
          return { kind: 'materialized', cohortId, excluded, sessions: sessionsOf(aggregate) }
        if (command.scheduleVersion <= current.scheduleVersion)
          return { kind: 'refused', reason: 'Esta agenda já foi substituída por outra.' }
        if (aggregate.cohort.status !== 'open')
          return { kind: 'refused', reason: 'A oficina foi cancelada: agende de novo.' }
        if (aggregate.sessions.some((session) => validDate(session.startsAt) <= now.getTime()))
          return {
            kind: 'refused',
            reason: 'A oficina já começou: as datas não mudam mais por aqui.',
          }
        if (
          aggregate.sessions.length !== command.encounters.length ||
          aggregate.sessions.some(
            (session, index) => session.lessonId !== command.encounters[index]?.lessonId,
          )
        )
          return { kind: 'refused', reason: 'O reagendamento muda as datas, não as aulas.' }
        // As datas novas nos mesmos encontros (o plano fixado e os ids ficam).
        for (const [index, session] of aggregate.sessions.entries()) {
          const encounter = command.encounters[index]!
          session.startsAt = new Date(validDate(encounter.startsAt)).toISOString()
          session.endsAt = new Date(validDate(encounter.endsAt)).toISOString()
          session.accessEndsAt = accessUntil(session.startsAt)
          const occurrence = aggregate.occurrences.find((item) => item.id === session.occurrenceId)
          if (occurrence) {
            occurrence.startsAt = session.startsAt
            occurrence.endsAt = session.endsAt
            occurrence.hardEndsAt = session.endsAt
            occurrence.version++
          }
          for (const grant of aggregate.grants.filter((item) => item.sessionId === session.id)) {
            grant.startsAt = session.startsAt
            grant.endsAt = session.accessEndsAt
          }
        }
        aggregate.cohort.teacherIds = conductorIds
        aggregate.cohort.teacherNames = names
        aggregate.cohort.educatorScopes = scopes
        aggregate.cohort.owner = owner
        // E-8: a escola ligou, desligou ou mudou o prazo. Política nova pede autorização nova de
        // cada família (a régua de sempre: a autorização guarda a política lida).
        if (!sameLiveRecordingPolicy(aggregate.cohort.recordingPolicy ?? null, schoolRecording))
          aggregate.cohort.recordingPolicy = schoolRecording
        // Os alunos: quem saiu da lista (ou perdeu a vaga) sai; quem chegou com a vaga entra.
        const keep = new Set(covered.map((participant) => participant.profileId))
        for (const enrollment of aggregate.enrollments) {
          if (enrollment.source !== 'institution' || enrollment.status !== 'active') continue
          if (enrollment.learnerId && keep.has(enrollment.learnerId)) continue
          enrollment.status = 'revoked'
          for (const grant of aggregate.grants.filter(
            (item) => item.enrollmentId === enrollment.id,
          ))
            grant.revokedAt ??= now.toISOString()
        }
        const present = new Set(
          aggregate.enrollments
            .filter((enrollment) => enrollment.status === 'active')
            .map((enrollment) => enrollment.learnerId),
        )
        for (const participant of covered)
          if (!present.has(participant.profileId)) enroll(aggregate, participant)
        this.audit(aggregate, SCHOOL_ACTOR, 'cohort.rescheduled-from-school', command.scheduleId)
        return { kind: 'materialized', cohortId, excluded, sessions: sessionsOf(aggregate) }
      },
    )
    if (result.kind === 'materialized')
      for (const occurrence of existing.occurrences)
        await this.options.onPermissionsChanged?.(occurrence.id)
    return result
  }

  private readonly schoolAuthorityCache = new Map<string, { allowed: boolean; until: number }>()

  /** A delegação de agora, guardada por 5 s (revogar vale em segundos); indisponível = não. */
  private async schoolAllows(
    owner: LiveCohortOwner,
    userId: string,
    action: LiveEducatorAction,
  ): Promise<boolean> {
    const authority = this.options.schoolAuthority
    if (!authority) return false
    const key = `${owner.institutionId}:${userId}:${action}:${owner.classId}:${owner.format}`
    const now = this.clock().getTime()
    const cached = this.schoolAuthorityCache.get(key)
    if (cached && cached.until > now) return cached.allowed
    const allowed =
      (await authority.allows(owner.institutionId, {
        userId,
        action,
        classId: owner.classId,
        format: owner.format,
      })) === true
    if (this.schoolAuthorityCache.size > 5_000) this.schoolAuthorityCache.clear()
    this.schoolAuthorityCache.set(key, { allowed, until: now + SCHOOL_AUTHORITY_CACHE_MS })
    return allowed
  }

  /**
   * Oficinas da escola E-6: quem vem do app Escola entra como educadora desta turma só se (1) a
   * turma é da escola do vínculo dela, (2) ela está na turma com o escopo vigente e (3) o serviço
   * das escolas confirma AGORA a delegação para uma das ações pedidas, na turma e no formato. Lido
   * antes de qualquer trava, sem I/O depois. Qualquer outra coisa devolve o ator como veio (e a sala
   * a trata como quem não está na turma).
   */
  async qualifySchoolEducator(
    actor: LiveActor,
    sessionId: string,
    actions: readonly LiveEducatorAction[],
  ): Promise<LiveActor> {
    const schools = actor.schoolStaffInstitutionIds
    if (!schools?.length || actor.staff || actor.support) return actor
    const aggregate = await this.repository.findBySession(sessionId)
    const owner = aggregate?.cohort.owner
    if (!aggregate || owner?.kind !== 'institution' || !schools.includes(owner.institutionId))
      return actor
    const now = this.clock().getTime()
    for (const action of actions) {
      if (!liveEducatorCan(aggregate.cohort, actor.id, action, now)) continue
      if (await this.schoolAllows(owner, actor.id, action)) return { ...actor, educator: true }
    }
    return actor
  }

  /**
   * E-7, a ajuda das oficinas da escola no app Escola: as turmas da escola do vínculo em que a
   * educadora pode conduzir ou ajudar AGORA (escopo vigente na turma e a delegação confirmada no
   * serviço das escolas), com os encontros e os nomes das crianças. Sem trava; nada é gravado.
   */
  async schoolHelpCohorts(actor: LiveActor): Promise<LiveSchoolHelpCohort[]> {
    const schools = actor.schoolStaffInstitutionIds
    if (!schools?.length || actor.staff || actor.support) return []
    const found = await this.repository.schoolCohortsTaughtBy(schools, actor.id)
    const allowed: LiveSchoolHelpCohort[] = []
    for (const aggregate of found)
      if (await this.schoolHelpAllowed(actor, aggregate)) allowed.push(schoolHelpCohort(aggregate))
    return allowed
  }

  /** A turma da escola deste encontro, se a educadora pode ver a ajuda dela agora; senão, null. */
  async schoolHelpCohortOf(
    actor: LiveActor,
    occurrenceId: string,
  ): Promise<LiveSchoolHelpCohort | null> {
    if (!actor.schoolStaffInstitutionIds?.length || actor.staff || actor.support) return null
    const aggregate = await this.repository.findByOccurrence(occurrenceId)
    if (!aggregate || !(await this.schoolHelpAllowed(actor, aggregate))) return null
    return schoolHelpCohort(aggregate)
  }

  private async schoolHelpAllowed(actor: LiveActor, aggregate: LiveCohortAggregate) {
    const owner = aggregate.cohort.owner
    if (
      owner?.kind !== 'institution' ||
      !actor.schoolStaffInstitutionIds?.includes(owner.institutionId) ||
      aggregate.cohort.status === 'draft'
    )
      return false
    const now = this.clock().getTime()
    for (const action of ['conduct', 'assist'] as const) {
      if (!liveEducatorCan(aggregate.cohort, actor.id, action, now)) continue
      if (await this.schoolAllows(owner, actor.id, action)) return true
    }
    return false
  }

  /** A agenda cancelada: a turma fecha e as vagas saem (nada é apagado). Repetir não muda nada. */
  async cancelSchoolWorkshop(input: LiveSchoolWorkshopCancel): Promise<{ cohortId: string }> {
    const command = LiveSchoolWorkshopCancelSchema.parse(input)
    const cohortId = schoolWorkshopCohortId(command.institutionId, command.rootScheduleId)
    const found = await this.repository.findCohort(cohortId)
    if (!found || found.cohort.owner?.institutionId !== command.institutionId)
      throw new LiveNotFoundError()
    await this.repository.transaction(cohortId, (aggregate) => {
      if (aggregate.cohort.owner?.scheduleId !== command.scheduleId) return
      if (aggregate.cohort.status === 'closed') return
      const now = this.clock().toISOString()
      aggregate.cohort.status = 'closed'
      for (const enrollment of aggregate.enrollments.filter((item) => item.status === 'active')) {
        enrollment.status = 'revoked'
        for (const grant of aggregate.grants.filter((item) => item.enrollmentId === enrollment.id))
          grant.revokedAt ??= now
      }
      this.audit(aggregate, SCHOOL_ACTOR, 'cohort.cancelled-by-school', command.scheduleId)
    })
    for (const occurrence of found.occurrences)
      await this.options.onPermissionsChanged?.(occurrence.id)
    return { cohortId }
  }

  private newOccurrence(sessionId: string, startsAt: string, endsAt: string): LiveOccurrence {
    return {
      id: this.id(),
      sessionId,
      startsAt,
      endsAt,
      hardEndsAt: endsAt,
      state: 'scheduled',
      version: 1,
      speakingMode: 'turns',
      chatEnabled: true,
      teachers: {},
      participants: [],
      messages: [],
      conductorId: null,
      recording: { state: 'not_started', published: false, version: 0, storageKey: null },
    }
  }

  /** The recording policy of a cohort: off (null), or valid and only for an online cohort. */
  private recordingPolicyInput(
    deliveryMode: LiveCohort['deliveryMode'],
    value: LiveRecordingPolicy | null | undefined,
  ): LiveRecordingPolicy | null {
    if (value === undefined || value === null) return null
    if (!liveDeliveryUsesMedia(liveDeliveryModeOf({ deliveryMode })))
      throw new ValidationError('Encontro presencial não tem gravação.')
    const issue = liveRecordingPolicyIssue(value)
    if (issue) throw new ValidationError(issue)
    return policyCopy(value)
  }

  /** Admin-only: status and the assigned teachers (with their display names). Audited. */
  async updateCohort(actor: LiveActor, id: string, patch: LiveUpdateCohort) {
    this.requireAdmin(actor)
    if (
      patch.status === undefined &&
      patch.teacherIds === undefined &&
      patch.teacherNames === undefined &&
      patch.recordingPolicy === undefined &&
      patch.educatorScopes === undefined &&
      patch.sale === undefined
    )
      throw new ValidationError('Informe o que muda na turma.')
    if (patch.recordingPolicy) {
      const issue = liveRecordingPolicyIssue(patch.recordingPolicy)
      if (issue) throw new ValidationError(issue)
    }
    const teacherIds = patch.teacherIds === undefined ? undefined : validTeachers(patch.teacherIds)
    let removedTeachers = false
    let recordingChanged = false
    let teachersAudited = false
    const result = await this.repository.transaction(id, (aggregate) => {
      const { cohort } = aggregate
      if (patch.status !== undefined) {
        if (cohort.status === 'archived' && patch.status !== 'archived')
          throw new LiveConflictError('Crie uma nova turma para preservar este histórico.')
        if (cohort.status !== patch.status) {
          cohort.status = patch.status
          this.audit(aggregate, actor, `cohort.${patch.status}`, id)
        }
      }
      if (teacherIds) {
        const removed = cohort.teacherIds.filter((teacher) => !teacherIds.includes(teacher))
        if (removed.length || teacherIds.some((teacher) => !cohort.teacherIds.includes(teacher))) {
          cohort.teacherIds = teacherIds
          this.audit(aggregate, actor, 'cohort.teachers-changed', id)
          teachersAudited = true
        }
        if (removed.length) {
          removedTeachers = true
          // A removed teacher's heartbeat must not keep a room "supervised".
          for (const occurrence of aggregate.occurrences) {
            const before = Object.keys(occurrence.teachers).length
            for (const teacher of removed) delete occurrence.teachers[teacher]
            if (Object.keys(occurrence.teachers).length !== before) occurrence.version++
          }
        }
      }
      if (patch.educatorScopes !== undefined || teacherIds) {
        // Escopo por pessoa da equipe: só de quem está na turma; tirar uma ação corta na hora.
        const next =
          patch.educatorScopes === undefined
            ? Object.fromEntries(
                Object.entries(cohort.educatorScopes ?? {}).filter(([teacher]) =>
                  cohort.teacherIds.includes(teacher),
                ),
              )
            : (patch.educatorScopes ?? {})
        const issue = liveEducatorScopesIssue(cohort.teacherIds, next)
        if (issue) throw new ValidationError(issue)
        if (JSON.stringify(next) !== JSON.stringify(cohort.educatorScopes ?? {})) {
          if (Object.keys(next).length) cohort.educatorScopes = structuredClone(next)
          else delete cohort.educatorScopes
          removedTeachers = true
          this.audit(aggregate, actor, 'cohort.educator-scopes-changed', id)
        }
      }
      if (patch.sale !== undefined) {
        // O preço vale para as próximas compras; ingresso já pago guarda o preço aceito.
        if (patch.sale) {
          const saleIssue = liveCohortSaleIssue(patch.sale)
          if (saleIssue) throw new ValidationError(saleIssue)
        }
        const next = patch.sale ? liveCohortSaleOf(patch.sale) : null
        // O mínimo só muda antes de qualquer venda, antes do prazo e sem formação decidida: senão
        // a turma vendida sem a regra seria cancelada, ou a cancelada voltaria à venda.
        if ((next?.minimumPaidSeats ?? null) !== (cohort.sale?.minimumPaidSeats ?? null))
          this.assertFormationMinimumChangeable(aggregate, next?.minimumPaidSeats ?? null)
        if (JSON.stringify(next) !== JSON.stringify(cohort.sale ?? null)) {
          if (next) cohort.sale = next
          else delete cohort.sale
          this.audit(aggregate, actor, 'cohort.sale-changed', id)
        }
      }
      if (patch.recordingPolicy !== undefined) {
        const next = this.recordingPolicyInput(cohort.deliveryMode, patch.recordingPolicy)
        const current = cohort.recordingPolicy ?? null
        if (next ? !sameLiveRecordingPolicy(current, next) : current !== null) {
          // A new policy invalidates every family's decision (the consent names the policy).
          cohort.recordingPolicy = next
          recordingChanged = true
          this.audit(aggregate, actor, 'cohort.recording-policy-changed', id)
        }
      }
      if (teacherIds || patch.teacherNames !== undefined) {
        // Names merge over the current ones and are pruned to the assigned teachers.
        const names =
          teacherNamesFor(cohort.teacherIds, {
            ...(cohort.teacherNames ?? {}),
            ...(patch.teacherNames ?? {}),
          }) ?? {}
        if (JSON.stringify(names) !== JSON.stringify(cohort.teacherNames ?? {})) {
          cohort.teacherNames = names
          if (!teachersAudited) this.audit(aggregate, actor, 'cohort.teacher-names-changed', id)
        }
      }
      return {
        cohort: structuredClone(cohort),
        occurrences: aggregate.occurrences.map((o) => o.id),
      }
    })
    if (removedTeachers || recordingChanged)
      for (const occurrenceId of result.occurrences)
        await this.options.onPermissionsChanged?.(occurrenceId)
    return result.cohort
  }

  async enroll(
    actor: LiveActor,
    cohortId: string,
    input: { accountId: string; learnerId: string | null; learnerName: string },
  ) {
    this.requireStaff(actor)
    // Cross-service lookup outside the database lock; no user-supplied name becomes identity.
    const found = await this.repository.findCohort(cohortId)
    if (!found?.cohort.courseId) throw new LiveNotFoundError()
    const adult = found.cohort.course?.audience === 'adult'
    if (adult && input.learnerId !== input.accountId)
      throw new ValidationError('Nesta turma, inscreva a própria conta do participante adulto.')
    const identity = await this.profiles.assertOwnership(
      input.accountId,
      adult ? null : input.learnerId,
    )
    return this.repository.transaction(
      cohortId,
      (aggregate) => {
        if ((aggregate.cohort.course?.audience === 'adult') !== adult)
          throw new LiveConflictError('A plataforma da turma mudou. Atualize a inscrição.')
        const active = aggregate.enrollments.filter((enrollment) => enrollment.status === 'active')
        // Idempotent: a double click (or a retry) returns the seat that already exists.
        const repeated = active.find((enrollment) =>
          input.learnerId
            ? enrollment.learnerId === input.learnerId
            : enrollment.learnerId === null &&
              enrollment.accountId === input.accountId &&
              sameName(enrollment.learnerName, input.learnerName) &&
              this.clock().getTime() - validDate(enrollment.createdAt) <=
                PENDING_ENROLLMENT_IDEMPOTENCY_MS,
        )
        if (repeated) {
          if (repeated.accountId !== input.accountId)
            throw new LiveConflictError('Esta criança já tem uma vaga nesta turma.')
          return repeated
        }
        if (aggregate.cohort.status !== 'open')
          throw new LiveConflictError('Esta turma não está aberta para inscrições.')
        // Reservas da compra que ainda não venceram também ocupam lugar.
        if (this.occupiedSeats(aggregate, this.clock().getTime()) >= aggregate.cohort.capacity)
          throw new LiveConflictError('Esta turma já está completa.')
        if (
          aggregate.sessions.every(
            (session) => validDate(session.accessEndsAt) <= this.clock().getTime(),
          )
        )
          throw new LiveConflictError('O período desta turma já terminou.')
        const enrollment: LiveEnrollment = {
          id: this.id(),
          cohortId,
          accountId: input.accountId,
          learnerId: input.learnerId,
          learnerName: input.learnerId ? identity.name : text(input.learnerName, 100),
          status: 'active',
          source: 'manual',
          createdAt: this.clock().toISOString(),
        }
        aggregate.enrollments.push(enrollment)
        for (const session of aggregate.sessions)
          aggregate.grants.push({
            id: this.id(),
            enrollmentId: enrollment.id,
            sessionId: session.id,
            startsAt: session.startsAt,
            endsAt: session.accessEndsAt,
            revokedAt: null,
          })
        this.audit(aggregate, actor, 'enrollment.created', enrollment.id)
        return enrollment
      },
      input.accountId,
    )
  }

  async assignLearner(actor: LiveActor, enrollmentId: string, learnerId: string) {
    const found = await this.repository.findByEnrollment(enrollmentId)
    const current = found?.enrollments.find((enrollment) => enrollment.id === enrollmentId)
    if (
      !found ||
      !current ||
      (!actor.staff && (actor.id !== actor.accountId || current.accountId !== actor.accountId))
    )
      throw new LiveNotFoundError()
    const adult = found.cohort.course?.audience === 'adult'
    if (adult && learnerId !== current.accountId)
      throw new ValidationError('Nesta turma, a vaga pertence à conta do participante adulto.')
    const identity = await this.profiles.assertOwnership(
      current.accountId,
      adult ? null : learnerId,
    )
    return this.repository.transaction(
      found.cohort.id,
      (aggregate) => {
        const enrollment = aggregate.enrollments.find((item) => item.id === enrollmentId)
        if (enrollment?.status !== 'active') throw new LiveNotFoundError()
        if (enrollment.learnerId && enrollment.learnerId !== learnerId)
          throw new LiveConflictError('Esta vaga já está vinculada a outra criança.')
        if (
          aggregate.enrollments.some(
            (item) =>
              item.id !== enrollmentId && item.learnerId === learnerId && item.status === 'active',
          )
        )
          throw new LiveConflictError('Esta criança já tem uma vaga nesta turma.')
        enrollment.learnerId = learnerId
        enrollment.learnerName = identity.name
        this.audit(aggregate, actor, 'enrollment.assigned', enrollment.id)
        return enrollment
      },
      current.accountId,
    )
  }

  /**
   * The family's decision on recording, for ONE seat (proposta Família, decisão preservada 14):
   * a current guardian with privacy permission decides for a child; an adult decides for their
   * own seat. The original Auth window and the exact viewed policy survive through COMMIT.
   */
  async decideRecordingConsent(
    actor: LiveActor,
    enrollmentId: string,
    input: LiveRecordingConsentDecision,
  ) {
    const authority = this.options.parentAuthority
    if (!authority) throw new LiveUnavailableError()
    const window = authority.begin(actor)
    const found = await this.repository.findByEnrollment(enrollmentId, window)
    window.assertCurrent()
    const current = found?.enrollments.find((enrollment) => enrollment.id === enrollmentId)
    if (!found || !current?.learnerId) throw new LiveNotFoundError()
    const ownAdult =
      found.cohort.course?.audience === 'adult' &&
      current.learnerId === actor.id &&
      current.accountId === actor.id
    await authority.session(actor, window, ownAdult)
    if (!ownAdult && !(await authority.profile(actor, current.learnerId, window)))
      throw new LiveNotFoundError()
    if (input.termsVersion !== LIVE_RECORDING_TERMS_VERSION)
      throw new LiveConflictError('O texto da autorização mudou. Leia de novo antes de decidir.')
    const result = await this.repository.transaction(
      found.cohort.id,
      (aggregate) => {
        const enrollment = aggregate.enrollments.find((item) => item.id === enrollmentId)
        if (enrollment?.status !== 'active') throw new LiveNotFoundError()
        if (
          enrollment.learnerId !== current.learnerId ||
          enrollment.accountId !== current.accountId ||
          aggregate.cohort.course?.audience !== found.cohort.course?.audience
        )
          throw new LiveConflictError()
        const policy = liveRecordingPolicyOf(aggregate.cohort)
        if (!policy) throw new LiveConflictError('Esta turma não grava os encontros.')
        if (!sameLiveRecordingPolicy(policy, input.policy))
          throw new LiveConflictError(
            'A política da gravação mudou. Leia de novo antes de decidir.',
          )
        window.assertCurrent()
        enrollment.recordingConsent = {
          granted: input.granted,
          termsVersion: LIVE_RECORDING_TERMS_VERSION,
          policy: policyCopy(policy),
          decidedAt: this.clock().toISOString(),
          decidedBy: actor.id,
        }
        this.audit(
          aggregate,
          actor,
          input.granted
            ? 'enrollment.recording-consent-granted'
            : 'enrollment.recording-consent-withdrawn',
          enrollment.id,
        )
        return {
          enrollment: structuredClone(enrollment),
          live: aggregate.occurrences
            .filter((item) => item.state === 'live')
            .map((item) => item.id),
        }
      },
      current.accountId,
      window,
    )
    if (!input.granted)
      for (const occurrenceId of result.live)
        await this.options.onPermissionsChanged?.(occurrenceId)
    return result.enrollment
  }

  /**
   * Reserva uma vaga durante a compra (a cotação do funil; proposta Família, Etapa 4). Ocupa lugar
   * até o prazo, sem acesso à sala nem à aula (só a vaga confirmada tem). Idempotente pela
   * operação da cotação: repetir devolve a mesma reserva.
   */
  async holdSeat(input: {
    operationId: string
    cohortId: string
    accountId: string
    learnerId: string | null
    holdMs?: number | null
  }) {
    const found = await this.repository.findCohort(input.cohortId)
    if (!found?.cohort.courseId) throw new LiveNotFoundError()
    const adult = found.cohort.course?.audience === 'adult'
    if (adult && input.learnerId !== null && input.learnerId !== input.accountId)
      throw new ValidationError('Nesta turma, a vaga é da própria conta do participante adulto.')
    const learnerId = adult ? input.accountId : input.learnerId
    // Quem compra escolhe só o próprio perfil (o pagador nunca vira responsável de outra criança).
    const identity = await this.profiles.assertOwnership(input.accountId, adult ? null : learnerId)
    return this.repository.transaction(
      input.cohortId,
      (aggregate) => {
        const now = this.clock().getTime()
        const repeated = aggregate.enrollments.find(
          (item) => item.hold?.operationId === input.operationId,
        )
        if (repeated) {
          if (repeated.accountId !== input.accountId)
            throw new LiveConflictError('Esta reserva é de outra conta.')
          return this.holdView(aggregate, repeated)
        }
        if (
          learnerId &&
          aggregate.enrollments.some(
            (item) =>
              item.learnerId === learnerId &&
              (item.status === 'active' || liveSeatHoldCurrent(item, now)),
          )
        )
          throw new LiveConflictError('Esta criança já tem uma vaga nesta turma.')
        if (aggregate.cohort.status !== 'open')
          throw new LiveConflictError('Esta turma não está aberta para inscrições.')
        if (!aggregate.cohort.sale) throw new LiveConflictError('Esta turma não está à venda.')
        this.assertFormationSellable(aggregate, now)
        if (this.occupiedSeats(aggregate, now) >= aggregate.cohort.capacity)
          throw new LiveConflictError('Esta turma já está completa.')
        if (aggregate.sessions.every((session) => validDate(session.startsAt) <= now))
          throw new LiveConflictError('Os encontros desta turma já começaram.')
        const enrollment: LiveEnrollment = {
          id: this.id(),
          cohortId: input.cohortId,
          accountId: input.accountId,
          learnerId,
          learnerName: learnerId ? identity.name : '',
          status: 'held',
          source: 'purchase',
          createdAt: new Date(now).toISOString(),
          hold: {
            operationId: input.operationId,
            expiresAt: this.formationCappedExpiry(aggregate, liveSeatHoldExpiry(now, input.holdMs)),
          },
        }
        aggregate.enrollments.push(enrollment)
        this.audit(aggregate, COMMERCE_ACTOR, 'enrollment.held', enrollment.id)
        return this.holdView(aggregate, enrollment)
      },
      input.accountId,
    )
  }

  /** A turma aberta à venda, com encontros ainda por começar; senão, nada. */
  private cohortOffer(
    aggregate: LiveCohortAggregate,
    discoverable: ReadonlySet<string>,
    now: number,
    /** A faixa do curso da turma; `null` = para todas as idades. */
    ageBand: AgeBand | null = null,
  ): LiveCohortOffer[] {
    const { cohort } = aggregate
    if (
      cohort.status !== 'open' ||
      !cohort.sale ||
      // A turma confirmada para um grupo não volta à venda.
      cohort.group?.status === 'confirmed' ||
      !cohort.courseId ||
      !discoverable.has(cohort.courseId) ||
      !aggregate.sessions.length ||
      aggregate.sessions.every((session) => validDate(session.startsAt) <= now)
    )
      return []
    const formation = this.formationOf(aggregate)
    // Depois do prazo de decisão, só a turma confirmada vende (técnica 08, seção 11); a cancelada
    // pela formação nunca volta à venda, mesmo que o mínimo saia.
    if (
      cohort.formation?.state === 'canceled' ||
      (formation &&
        !liveFormationSellable({ state: formation.state, decisionAt: formation.decisionAt, now }))
    )
      return []
    return [
      {
        cohortId: cohort.id,
        title: cohort.title,
        courseTitle: cohort.course?.title ?? null,
        timeZone: cohort.timeZone,
        deliveryMode: cohort.deliveryMode ?? 'online_live',
        occurrencePriceCents: cohort.sale.occurrencePriceCents,
        occurrences: [...aggregate.sessions]
          .sort((a, b) => a.order - b.order)
          .map((session) => ({ startsAt: session.startsAt, endsAt: session.endsAt })),
        groupOccurrencePriceCents: cohort.sale.groupOccurrencePriceCents ?? null,
        capacity: cohort.capacity,
        empty: this.occupiedSeats(aggregate, now) === 0,
        full: this.occupiedSeats(aggregate, now) >= cohort.capacity,
        ageBand,
        ...(formation ? { formation } : {}),
      },
    ]
  }

  /**
   * A formação da turma vendida com mínimo (técnica 08, seção 11), ou `null` sem mínimo. Pagas =
   * crianças diferentes com a vaga comprada e confirmada; reservas, convidadas da turma exclusiva,
   * vagas gratuitas da equipe e outras turmas não contam.
   */
  private formationOf(aggregate: LiveCohortAggregate): LiveFormationView | null {
    const minimum = aggregate.cohort.sale?.minimumPaidSeats
    if (!minimum || !aggregate.sessions.length) return null
    const first = aggregate.sessions.reduce((earliest, session) =>
      validDate(session.startsAt) < validDate(earliest.startsAt) ? session : earliest,
    )
    const paid = new Set(
      aggregate.enrollments
        .filter((item) => item.status === 'active' && item.source === 'purchase' && item.purchase)
        .map((item) => item.learnerId ?? item.id),
    )
    return {
      state: liveFormationState({
        minimumPaidSeats: minimum,
        formation: aggregate.cohort.formation,
      }),
      minimumPaidSeats: minimum,
      decisionAt: liveFormationDecisionAt(first.startsAt),
      paidSeats: paid.size,
    }
  }

  /** Na turma formando, a reserva vence no prazo de decisão: nenhum pagamento fica pendurado. */
  private formationCappedExpiry(aggregate: LiveCohortAggregate, expiresAt: string): string {
    const formation = this.formationOf(aggregate)
    if (formation?.state !== 'forming') return expiresAt
    return Date.parse(formation.decisionAt) < Date.parse(expiresAt)
      ? formation.decisionAt
      : expiresAt
  }

  private assertFormationMinimumChangeable(aggregate: LiveCohortAggregate, minimum: number | null) {
    const now = this.clock().getTime()
    if (aggregate.cohort.formation)
      throw new LiveConflictError('A formação desta turma já foi decidida: o mínimo não muda mais.')
    const sold =
      aggregate.enrollments.some(
        (item) =>
          (item.status === 'active' && item.source === 'purchase') ||
          liveSeatHoldCurrent(item, now),
      ) || liveGroupCurrent(aggregate.cohort.group, now)
    if (sold)
      throw new LiveConflictError(
        'Esta turma já tem vendas ou reservas: o mínimo só muda antes de vender.',
      )
    const first = aggregate.sessions
      .map((session) => validDate(session.startsAt))
      .sort((a, b) => a - b)[0]
    if (
      minimum !== null &&
      first !== undefined &&
      now >= Date.parse(liveFormationDecisionAt(new Date(first).toISOString()))
    )
      throw new LiveConflictError(
        'O prazo de decisão desta turma já passou: não dá para pôr um mínimo agora.',
      )
  }

  private assertFormationSellable(aggregate: LiveCohortAggregate, now: number) {
    if (aggregate.cohort.formation?.state === 'canceled')
      throw new LiveConflictError('Esta turma foi cancelada por não juntar o mínimo de crianças.')
    const formation = this.formationOf(aggregate)
    if (!formation) return
    if (formation.state === 'canceled')
      throw new LiveConflictError('Esta turma foi cancelada por não juntar o mínimo de crianças.')
    if (!liveFormationSellable({ state: formation.state, decisionAt: formation.decisionAt, now }))
      throw new LiveConflictError(
        'O prazo para formar esta turma acabou. Ela só volta à venda se for confirmada.',
      )
  }

  /**
   * A decisão da formação, sob a trava da turma (técnica 08, seção 11): confirma quando junta o
   * mínimo de pagas ou quando a turma exclusiva foi paga; no prazo de decisão, sem o mínimo,
   * cancela. Cancelar tira a turma da venda, libera as reservas e cancela os encontros que não
   * começaram; as vagas pagas ficam, com a turma `canceled`, para o funil devolver cada pagamento.
   */
  /**
   * As compras pagas das turmas canceladas pela formação (vagas e a turma exclusiva paga), por até
   * 60 dias depois do cancelamento: o funil grava cada uma e devolve o pagamento inteiro. Repetir a
   * lista é seguro (o funil não devolve duas vezes o mesmo componente).
   */
  async canceledPurchases(): Promise<{ purchases: LiveCanceledPurchase[] }> {
    const since = new Date(this.clock().getTime() - LIVE_CANCELED_PURCHASES_DAYS * 86_400_000)
    const purchases: LiveCanceledPurchase[] = []
    for (const cohortId of await this.repository.cohortsCanceledSince(since)) {
      const found = await this.repository.findCohort(cohortId)
      const formation = found?.cohort.formation
      if (!found || formation?.state !== 'canceled' || !formation.decidedAt) continue
      const of = (purchase: { orderId: string; componentId: string }) => ({
        cohortId,
        orderId: purchase.orderId,
        componentId: purchase.componentId,
        canceledAt: formation.decidedAt as string,
      })
      for (const item of found.enrollments)
        if (item.status === 'active' && item.source === 'purchase' && item.purchase)
          purchases.push(of(item.purchase))
      const group = found.cohort.group
      if (group?.status === 'confirmed' && group.purchase) purchases.push(of(group.purchase))
    }
    return { purchases: purchases.slice(0, 500) }
  }

  async reconcileFormations(): Promise<number> {
    let decided = 0
    let failure: unknown = null
    // Uma turma com erro não segura as outras; o primeiro erro sobe no fim para o log.
    for (const cohortId of await this.repository.cohortsForming())
      try {
        decided += await this.decideFormation(cohortId)
      } catch (error) {
        failure ??= error
      }
    if (failure) throw failure
    return decided
  }

  private decideFormation(cohortId: string): Promise<number> {
    return this.repository.transaction(cohortId, (aggregate) => {
      const now = this.clock().getTime()
      const formation = this.formationOf(aggregate)
      if (!formation) return 0
      const decision = liveFormationDecision({
        state: formation.state,
        minimumPaidSeats: formation.minimumPaidSeats,
        paidSeats: formation.paidSeats,
        groupPaid: aggregate.cohort.group?.status === 'confirmed',
        decisionAt: formation.decisionAt,
        now,
      })
      if (decision !== 'confirm' && decision !== 'cancel') return 0
      const decidedAt = new Date(now).toISOString()
      aggregate.cohort.formation = {
        state: decision === 'confirm' ? 'confirmed' : 'canceled',
        decidedAt,
        paidSeats: formation.paidSeats,
      }
      if (decision === 'cancel') {
        for (const item of aggregate.enrollments)
          if (item.status === 'held') {
            item.status = 'released'
            this.audit(aggregate, COMMERCE_ACTOR, 'enrollment.hold-released', item.id)
          }
        if (aggregate.cohort.group?.status === 'held') aggregate.cohort.group.status = 'released'
        for (const occurrence of aggregate.occurrences)
          if (occurrence.state === 'scheduled') {
            occurrence.state = 'cancelled'
            occurrence.version++
          }
      }
      this.audit(
        aggregate,
        COMMERCE_ACTOR,
        decision === 'confirm' ? 'cohort.formation-confirmed' : 'cohort.formation-canceled',
        aggregate.cohort.id,
      )
      return 1
    })
  }

  private holdView(aggregate: LiveCohortAggregate, enrollment: LiveEnrollment) {
    const now = this.clock().getTime()
    const formation = this.formationOf(aggregate)
    return {
      holdId: enrollment.id,
      cohortId: aggregate.cohort.id,
      status: enrollment.status,
      current: liveSeatHoldCurrent(enrollment, now) || enrollment.status === 'active',
      expiresAt: enrollment.hold?.expiresAt ?? null,
      courseId: aggregate.cohort.courseId ?? null,
      title: aggregate.cohort.title,
      timeZone: aggregate.cohort.timeZone,
      deliveryMode: aggregate.cohort.deliveryMode ?? 'online_live',
      occurrencePriceCents: aggregate.cohort.sale?.occurrencePriceCents ?? null,
      // A turma com mínimo ainda formando: o texto do ingresso cita quantas crianças e o prazo
      // (seção 11). Confirmada, o texto não fala em cancelamento.
      ...(formation?.state === 'forming'
        ? {
            formation: {
              minimumPaidSeats: formation.minimumPaidSeats,
              decisionAt: formation.decisionAt,
            },
          }
        : {}),
      occurrences: [...aggregate.sessions]
        .sort((a, b) => a.order - b.order)
        .map((session) => ({
          occurrenceId: session.occurrenceId,
          sessionId: session.id,
          startsAt: session.startsAt,
          endsAt: session.endsAt,
        })),
    }
  }

  /** Lugares tomados: com a turma exclusiva vigente, todos; senão, vagas e reservas vigentes. */
  private occupiedSeats(aggregate: LiveCohortAggregate, now: number, exceptId?: string) {
    return liveCohortOccupiedSeats(
      {
        capacity: aggregate.cohort.capacity,
        group: aggregate.cohort.group,
        occupied: liveOccupiedSeats(
          aggregate.enrollments.filter((item) => item.id !== exceptId && item.source !== 'group'),
          now,
        ),
      },
      now,
    )
  }

  private groupView(aggregate: LiveCohortAggregate): LiveGroupHoldView {
    const group = aggregate.cohort.group
    if (!group) throw new LiveNotFoundError()
    const now = this.clock().getTime()
    return {
      groupBookingId: group.id,
      cohortId: aggregate.cohort.id,
      status: group.status,
      current: liveGroupCurrent(group, now),
      expiresAt: group.expiresAt,
      title: aggregate.cohort.title,
      timeZone: aggregate.cohort.timeZone,
      deliveryMode: aggregate.cohort.deliveryMode ?? 'online_live',
      capacity: group.slots.length,
      groupOccurrencePriceCents: aggregate.cohort.sale?.groupOccurrencePriceCents ?? null,
      occurrences: [...aggregate.sessions]
        .sort((a, b) => a.order - b.order)
        .map((session) => ({
          occurrenceId: session.occurrenceId,
          sessionId: session.id,
          startsAt: session.startsAt,
          endsAt: session.endsAt,
        })),
    }
  }

  /**
   * A turma INTEIRA reservada para um grupo durante a compra (proposta Família, Etapa 4, decisão
   * preservada 9). Só turma aberta, vendida inteira, sem nenhum lugar tomado e antes do primeiro
   * encontro. A mesma operação devolve a mesma reserva.
   */
  async holdGroup(input: {
    operationId: string
    cohortId: string
    accountId: string
    holdMs?: number | null
  }): Promise<LiveGroupHoldView> {
    return this.repository.transaction(input.cohortId, (aggregate) => {
      const now = this.clock().getTime()
      const { cohort } = aggregate
      if (!cohort.courseId) throw new LiveNotFoundError()
      if (cohort.group?.operationId === input.operationId) {
        if (cohort.group.accountId !== input.accountId)
          throw new LiveConflictError('Esta reserva é de outra conta.')
        return this.groupView(aggregate)
      }
      if (cohort.status !== 'open')
        throw new LiveConflictError('Esta turma não está aberta para inscrições.')
      if (!cohort.sale?.groupOccurrencePriceCents)
        throw new LiveConflictError('Esta turma não é vendida inteira.')
      this.assertFormationSellable(aggregate, now)
      // Quem reservou a turma inteira e não pagou não a tira da venda de novo por 24 h: a reserva
      // vencida não vira um bloqueio renovável da venda por vaga.
      if (
        cohort.group &&
        cohort.group.status !== 'confirmed' &&
        cohort.group.accountId === input.accountId &&
        now - validDate(cohort.group.expiresAt) < GROUP_HOLD_COOLDOWN_MS
      )
        throw new LiveConflictError(
          'Você reservou esta turma há pouco e não concluiu o pagamento. Ela voltou para a venda por vaga.',
        )
      if (this.occupiedSeats(aggregate, now) > 0)
        throw new LiveConflictError(
          'Esta turma já tem lugares tomados e não pode ser comprada inteira.',
        )
      if (aggregate.sessions.some((session) => validDate(session.startsAt) <= now))
        throw new LiveConflictError('Os encontros desta turma já começaram.')
      cohort.group = {
        id: this.id(),
        accountId: input.accountId,
        operationId: input.operationId,
        status: 'held',
        expiresAt: this.formationCappedExpiry(
          aggregate,
          liveGroupHoldExpiry(now, input.holdMs ?? LIVE_SEAT_HOLD_DEFAULT_MS),
        ),
        createdAt: new Date(now).toISOString(),
        slots: Array.from({ length: cohort.capacity }, () => ({
          id: this.id(),
          invitation: null,
          enrollmentId: null,
        })),
        purchase: null,
      }
      this.audit(aggregate, COMMERCE_ACTOR, 'group.held', cohort.group.id)
      return this.groupView(aggregate)
    })
  }

  /** Desfaz a reserva do grupo ainda não paga (a compra foi abandonada). */
  async releaseGroupHold(cohortId: string, operationId: string): Promise<LiveGroupHoldView> {
    return this.repository.transaction(cohortId, (aggregate) => {
      const group = aggregate.cohort.group
      if (!group || group.operationId !== operationId) throw new LiveNotFoundError()
      if (group.status === 'held') {
        group.status = 'released'
        this.audit(aggregate, COMMERCE_ACTOR, 'group.hold-released', group.id)
      }
      return this.groupView(aggregate)
    })
  }

  /**
   * O pagamento entregue confirma a turma do grupo, sob a trava da turma. Reentrega devolve a mesma
   * confirmação; pagamento que chega depois do prazo com a turma já tomada vai para revisão (outra
   * turma ou devolução), nunca passa da lotação.
   */
  async confirmGroupBooking(input: {
    groupBookingId: string
    cohortId: string
    occurrenceIds: readonly string[]
    purchase: Omit<LiveSeatPurchase, 'confirmedAt'>
  }): Promise<{ kind: 'confirmed'; groupBookingId: string } | { kind: 'review'; reason: string }> {
    return this.repository.transaction(input.cohortId, (aggregate) => {
      const now = this.clock().getTime()
      const group = aggregate.cohort.group
      if (!group || group.id !== input.groupBookingId)
        return {
          kind: 'review' as const,
          reason: 'A turma reservada desta compra não foi encontrada.',
        }
      if (aggregate.cohort.status !== 'open' && group.status !== 'confirmed')
        return {
          kind: 'review' as const,
          reason: 'A turma foi fechada pela equipe: escolha outra turma ou devolva.',
        }
      if (aggregate.cohort.formation?.state === 'canceled' && group.status !== 'confirmed')
        return {
          kind: 'review' as const,
          reason:
            'A turma foi cancelada por não juntar o mínimo de crianças: o valor volta ao pagador.',
        }
      const all = new Set(aggregate.sessions.map((session) => session.occurrenceId))
      if (
        new Set(input.occurrenceIds).size !== all.size ||
        input.occurrenceIds.some((occurrenceId) => !all.has(occurrenceId))
      )
        return {
          kind: 'review' as const,
          reason: 'A compra não cobre todos os encontros da turma.',
        }
      if (group.status === 'confirmed')
        return group.purchase?.operationId === input.purchase.operationId
          ? { kind: 'confirmed' as const, groupBookingId: group.id }
          : { kind: 'review' as const, reason: 'Esta turma já foi confirmada por outra compra.' }
      const free =
        liveGroupCurrent(group, now) ||
        (liveOccupiedSeats(
          aggregate.enrollments.filter((item) => item.source !== 'group'),
          now,
        ) === 0 &&
          aggregate.sessions.every((session) => validDate(session.startsAt) > now))
      if (!free)
        return {
          kind: 'review' as const,
          reason:
            'O pagamento chegou depois do prazo da reserva e a turma já não está livre: escolha outra turma ou devolva.',
        }
      group.status = 'confirmed'
      group.purchase = { ...input.purchase, confirmedAt: new Date(now).toISOString() }
      this.audit(aggregate, COMMERCE_ACTOR, 'group.confirmed-by-purchase', group.id)
      return { kind: 'confirmed' as const, groupBookingId: group.id }
    })
  }

  /** As turmas exclusivas compradas por esta conta, com o estado mínimo de cada lugar. */
  async groupsOfBuyer(actor: LiveActor) {
    if (actor.id !== actor.accountId) throw new LiveAccessError('Entre com a conta do responsável.')
    const now = this.clock().getTime()
    const cohorts = await this.repository.cohortsWithGroupOf(actor.accountId)
    return {
      groups: cohorts.flatMap((aggregate) => {
        const group = aggregate.cohort.group
        if (
          !group ||
          group.accountId !== actor.accountId ||
          (group.status !== 'confirmed' && group.status !== 'withdrawn')
        )
          return []
        const deadline = liveGroupWithdrawalDeadline(group, aggregate.sessions)
        return [
          {
            ...this.groupView(aggregate),
            started: aggregate.sessions.some((session) => validDate(session.startsAt) <= now),
            slots: group.slots.map((slot) => ({
              ...liveGroupSlotState(slot, aggregate.enrollments, now),
              // O lugar reaberto pela equipe depois do início: convite até o encontro seguinte.
              ...(slot.reopenedUntil && validDate(slot.reopenedUntil) > now
                ? { reopenedUntil: slot.reopenedUntil }
                : {}),
            })),
            // A desistência no prazo (7 dias do pagamento, antes do primeiro encontro).
            withdrawUntil: deadline && Date.parse(deadline) > now ? deadline : null,
            withdrawnAt: group.withdrawal?.requestedAt ?? null,
          },
        ]
      }),
    }
  }

  private async buyerGroup(actor: LiveActor, cohortId: string) {
    if (actor.id !== actor.accountId) throw new LiveAccessError('Entre com a conta do responsável.')
    const found = await this.repository.findCohort(cohortId)
    if (found?.cohort.group?.accountId !== actor.accountId) throw new LiveNotFoundError()
    return found
  }

  /**
   * O comprador convida uma família para um lugar livre: um link novo de uso único (o anterior
   * deixa de valer), até o primeiro encontro. Só antes do início.
   */
  async inviteToGroupSlot(actor: LiveActor, cohortId: string, slotId: string) {
    await this.buyerGroup(actor, cohortId)
    return this.repository.transaction(cohortId, (aggregate) => {
      const now = this.clock().getTime()
      const group = aggregate.cohort.group
      if (group?.accountId !== actor.accountId || group.status !== 'confirmed')
        throw new LiveNotFoundError()
      const slot = group.slots.find((item) => item.id === slotId)
      if (!slot) throw new LiveNotFoundError()
      // Antes do início, até o primeiro encontro; depois, só o lugar que a equipe reabriu.
      const deadline = liveGroupInvitationDeadline({
        slot,
        sessionStarts: aggregate.sessions.map((session) => session.startsAt),
        now,
      })
      if (!deadline)
        throw new LiveConflictError('Os encontros já começaram: os lugares não mudam mais.')
      if (liveGroupSlotState(slot, aggregate.enrollments, now).state === 'accepted')
        throw new LiveConflictError('Este lugar já tem uma criança. Libere o lugar antes.')
      const issued = liveGroupInvitationIssue({
        cohortId,
        invitationId: this.id(),
        now,
        firstStartsAt: deadline,
      })
      slot.invitation = issued.invitation
      this.audit(aggregate, actor, 'group.invited', slot.id)
      return { slotId: slot.id, token: issued.token, expiresAt: issued.invitation.expiresAt }
    })
  }

  /**
   * O comprador libera um lugar antes do início: o convite deixa de valer e, se uma criança já
   * tinha aceitado, a vaga dela é retirada (sem devolução: a compra é da turma inteira).
   */
  async releaseGroupSlot(actor: LiveActor, cohortId: string, slotId: string) {
    const found = await this.buyerGroup(actor, cohortId)
    const result = await this.repository.transaction(cohortId, (aggregate) => {
      const now = this.clock().getTime()
      const group = aggregate.cohort.group
      if (group?.accountId !== actor.accountId || group.status !== 'confirmed')
        throw new LiveNotFoundError()
      const slot = group.slots.find((item) => item.id === slotId)
      if (!slot) throw new LiveNotFoundError()
      if (aggregate.sessions.some((session) => validDate(session.startsAt) <= now))
        throw new LiveConflictError('Os encontros já começaram: os lugares não mudam mais.')
      this.emptyGroupSlot(aggregate, slot, now)
      this.audit(aggregate, actor, 'group.slot-released', slot.id)
      return liveGroupSlotState(slot, aggregate.enrollments, now)
    })
    for (const occurrence of found.occurrences)
      await this.options.onPermissionsChanged?.(occurrence.id)
    return result
  }

  /**
   * A troca excepcional de um lugar da turma exclusiva depois do início (técnica 08, "com caso e
   * autoridade"; decisão da direção de 07/12/2026): só a administração da equipe, com o motivo
   * registrado na turma. A criança do lugar sai (vaga, acesso e sala, como na liberação) e o
   * comprador pode convidar outra família até o começo do encontro seguinte. Antes do início quem
   * libera é o comprador; sem encontro pela frente, não há o que reabrir.
   */
  async recoverGroupSlot(actor: LiveActor, cohortId: string, slotId: string, reason: string) {
    this.requireAdmin(actor)
    const issue = liveGroupRecoveryReasonIssue(reason)
    if (issue) throw new ValidationError(issue)
    const found = await this.repository.findCohort(cohortId)
    if (!found) throw new LiveNotFoundError()
    const result = await this.repository.transaction(cohortId, (aggregate) => {
      const now = this.clock().getTime()
      const group = aggregate.cohort.group
      if (group?.status !== 'confirmed') throw new LiveNotFoundError()
      const slot = group.slots.find((item) => item.id === slotId)
      if (!slot) throw new LiveNotFoundError()
      const starts = aggregate.sessions
        .map((session) => validDate(session.startsAt))
        .sort((a, b) => a - b)
      if (!starts.length || starts[0]! > now)
        throw new LiveConflictError(
          'Os encontros ainda não começaram: quem comprou pode liberar o lugar.',
        )
      const next = starts.find((start) => start > now)
      if (next === undefined)
        throw new LiveConflictError('Não há encontro pela frente para outra criança entrar.')
      const enrollmentId = slot.enrollmentId
      this.emptyGroupSlot(aggregate, slot, now)
      slot.reopenedUntil = new Date(next).toISOString()
      group.recoveries = [
        ...(group.recoveries ?? []),
        {
          slotId: slot.id,
          enrollmentId,
          actorId: actor.id,
          reason: reason.trim(),
          recoveredAt: new Date(now).toISOString(),
          reopenedUntil: slot.reopenedUntil,
        },
      ]
      this.audit(aggregate, actor, 'group.slot-recovered', slot.id)
      return {
        slotId: slot.id,
        reopenedUntil: slot.reopenedUntil,
        state: liveGroupSlotState(slot, aggregate.enrollments, now),
      }
    })
    for (const occurrence of found.occurrences)
      await this.options.onPermissionsChanged?.(occurrence.id)
    return result
  }

  /** Esvazia o lugar: o convite deixa de valer e a criança sai da turma (vaga, acesso e sala). */
  private emptyGroupSlot(aggregate: LiveCohortAggregate, slot: LiveGroupSlot, now: number) {
    slot.invitation = null
    const enrollment = aggregate.enrollments.find((item) => item.id === slot.enrollmentId)
    if (enrollment?.status === 'active') {
      enrollment.status = 'revoked'
      for (const grant of aggregate.grants.filter((item) => item.enrollmentId === enrollment.id))
        grant.revokedAt ??= new Date(now).toISOString()
      for (const occurrence of aggregate.occurrences) {
        const participant = occurrence.participants.find(
          (item) => item.learnerId === enrollment.learnerId,
        )
        if (participant) {
          participant.admission = 'removed'
          participant.turnGranted = false
          participant.muteEpoch++
          occurrence.version++
        }
      }
    }
    slot.enrollmentId = null
  }

  /**
   * A desistência no prazo (CDC, art. 49), pedida pelo funil antes de devolver o dinheiro: em até 7
   * dias depois do pagamento e antes do primeiro encontro. Todos os lugares se esvaziam (as crianças
   * convidadas saem), a turma volta à venda e fica a marca da desistência. Repetir devolve o mesmo
   * resultado; outra compra, prazo vencido ou turma começada são recusados com a frase.
   */
  async withdrawGroupBooking(
    cohortId: string,
    input: LiveGroupWithdrawalCommand,
  ): Promise<LiveGroupWithdrawalResult> {
    const found = await this.repository.findCohort(cohortId)
    if (!found) throw new LiveNotFoundError()
    const result = await this.repository.transaction(
      cohortId,
      (aggregate): LiveGroupWithdrawalResult => {
        const now = this.clock().getTime()
        const group = aggregate.cohort.group
        if (!group || group.id !== input.groupBookingId)
          return { kind: 'refused', reason: 'A turma desta compra não foi encontrada.' }
        const sameOrder =
          group.purchase?.orderId === input.orderId &&
          group.purchase.componentId === input.componentId
        if (!sameOrder) return { kind: 'refused', reason: 'Esta compra não é a desta turma.' }
        if (group.status === 'withdrawn' && group.withdrawal)
          return {
            kind: 'withdrawn',
            groupBookingId: group.id,
            withdrawnAt: group.withdrawal.requestedAt,
          }
        const issue = liveGroupWithdrawalIssue(group, aggregate.sessions, now)
        if (issue) return { kind: 'refused', reason: issue }
        for (const slot of group.slots) this.emptyGroupSlot(aggregate, slot, now)
        const withdrawnAt = new Date(now).toISOString()
        group.status = 'withdrawn'
        group.withdrawal = {
          requestedAt: withdrawnAt,
          orderId: input.orderId,
          componentId: input.componentId,
        }
        this.audit(aggregate, COMMERCE_ACTOR, 'group.withdrawn-by-purchase', group.id)
        return { kind: 'withdrawn', groupBookingId: group.id, withdrawnAt }
      },
    )
    if (result.kind === 'withdrawn')
      for (const occurrence of found.occurrences)
        await this.options.onPermissionsChanged?.(occurrence.id)
    return result
  }

  private async invitationOf(token: string) {
    const parsed = liveGroupInvitationToken(token)
    if (!parsed) throw new LiveNotFoundError()
    const found = await this.repository.findCohort(parsed.cohortId)
    const slot = found?.cohort.group?.slots.find(
      (item) => item.invitation?.id === parsed.invitationId,
    )
    if (
      found?.cohort.group?.status !== 'confirmed' ||
      !slot?.invitation ||
      !liveGroupInvitationMatches(slot.invitation, parsed.secret) ||
      validDate(slot.invitation.expiresAt) <= this.clock().getTime()
    )
      throw new LiveNotFoundError()
    return { found, parsed, slotId: slot.id }
  }

  /** O que o convite oferece, para a família decidir: a oficina e os encontros, sem o comprador. */
  async previewGroupInvitation(actor: LiveActor, token: string) {
    if (actor.id !== actor.accountId) throw new LiveAccessError('Entre com a conta do responsável.')
    const { found } = await this.invitationOf(token)
    const view = this.groupView(found)
    return {
      cohortId: view.cohortId,
      title: view.title,
      courseTitle: found.cohort.course?.title ?? null,
      audience: found.cohort.course?.audience ?? 'kids',
      timeZone: view.timeZone,
      deliveryMode: view.deliveryMode,
      occurrences: view.occurrences.map(({ startsAt, endsAt }) => ({ startsAt, endsAt })),
    }
  }

  /**
   * A família aceita o convite com a PRÓPRIA criança: o responsável atual com autoridade sobre o
   * perfil (ou o próprio adulto, na turma adulta). O lugar vira a vaga dela, com o acesso dos
   * encontros até o fim da continuidade da compra do grupo. Sem pagamento, sem assinatura, e o
   * comprador não vira responsável. O convite é consumido.
   */
  async acceptGroupInvitation(actor: LiveActor, token: string, learnerId: string) {
    const authority = this.options.parentAuthority
    if (!authority) throw new LiveUnavailableError()
    const window = authority.begin(actor)
    const { found, parsed, slotId } = await this.invitationOf(token)
    window.assertCurrent()
    const adult = found.cohort.course?.audience === 'adult'
    if (adult && learnerId !== actor.id)
      throw new ValidationError('Nesta turma, o lugar é da própria conta do participante adulto.')
    await authority.session(actor, window, adult)
    // A autoridade ATUAL do responsável sobre o perfil decide (o segundo responsável também aceita);
    // o nome público vem das identidades na leitura, nunca daqui.
    if (!adult && !(await authority.profile(actor, learnerId, window)))
      throw new LiveNotFoundError()
    const result = await this.repository.transaction(
      parsed.cohortId,
      (aggregate) => {
        const now = this.clock().getTime()
        const group = aggregate.cohort.group
        const slot = group?.slots.find((item) => item.id === slotId)
        if (
          group?.status !== 'confirmed' ||
          !group.purchase ||
          !slot?.invitation ||
          slot.invitation.id !== parsed.invitationId ||
          !liveGroupInvitationMatches(slot.invitation, parsed.secret) ||
          validDate(slot.invitation.expiresAt) <= now
        )
          throw new LiveNotFoundError()
        if (aggregate.cohort.status !== 'open')
          throw new LiveConflictError('Esta turma não está aberta.')
        if (
          !liveGroupInvitationDeadline({
            slot,
            sessionStarts: aggregate.sessions.map((session) => session.startsAt),
            now,
          })
        )
          throw new LiveConflictError('Os encontros já começaram: o convite não vale mais.')
        if (
          aggregate.enrollments.some(
            (item) => item.learnerId === learnerId && item.status === 'active',
          )
        )
          throw new LiveConflictError('Esta criança já tem uma vaga nesta turma.')
        // O lugar reaberto pela equipe volta à regra de sempre assim que alguém o ocupa.
        slot.reopenedUntil = null
        const enrollment: LiveEnrollment = {
          id: this.id(),
          cohortId: aggregate.cohort.id,
          accountId: actor.accountId,
          learnerId,
          learnerName: '',
          status: 'active',
          source: 'group',
          groupSlotId: slot.id,
          createdAt: new Date(now).toISOString(),
          purchase: group.purchase,
        }
        aggregate.enrollments.push(enrollment)
        const grantIds: string[] = []
        for (const session of aggregate.sessions) {
          const endsAt =
            validDate(group.purchase.continuationEndsAt) > validDate(session.startsAt)
              ? group.purchase.continuationEndsAt
              : session.accessEndsAt
          const grant = {
            id: this.id(),
            enrollmentId: enrollment.id,
            sessionId: session.id,
            startsAt: session.startsAt,
            endsAt,
            revokedAt: null,
          }
          aggregate.grants.push(grant)
          grantIds.push(grant.id)
        }
        slot.enrollmentId = enrollment.id
        slot.invitation = null
        this.audit(aggregate, actor, 'group.invitation-accepted', slot.id)
        return { enrollmentId: enrollment.id, cohortId: aggregate.cohort.id, grantIds }
      },
      actor.accountId,
      window,
    )
    window.assertCurrent()
    return result
  }

  /** Desfaz uma reserva ainda não confirmada (a compra foi abandonada ou cancelada). */
  async releaseSeatHold(holdId: string, operationId: string) {
    const found = await this.repository.findByEnrollment(holdId)
    if (!found) throw new LiveNotFoundError()
    return this.repository.transaction(found.cohort.id, (aggregate) => {
      const item = aggregate.enrollments.find((entry) => entry.id === holdId)
      if (!item || item.hold?.operationId !== operationId) throw new LiveNotFoundError()
      if (item.status === 'held') {
        item.status = 'released'
        this.audit(aggregate, COMMERCE_ACTOR, 'enrollment.hold-released', item.id)
      }
      return this.holdView(aggregate, item)
    })
  }

  /** Reservas vencidas já não ocupam lugar; aqui ficam registradas como liberadas. */
  async releaseExpiredHolds(): Promise<number> {
    const now = this.clock()
    let released = 0
    for (const cohortId of await this.repository.cohortsWithExpiredHolds(now))
      released += await this.repository.transaction(cohortId, (aggregate) => {
        let count = 0
        for (const item of aggregate.enrollments)
          if (item.status === 'held' && !liveSeatHoldCurrent(item, now.getTime())) {
            item.status = 'released'
            this.audit(aggregate, COMMERCE_ACTOR, 'enrollment.hold-expired', item.id)
            count++
          }
        const group = aggregate.cohort.group
        if (group?.status === 'held' && !liveGroupCurrent(group, now.getTime())) {
          group.status = 'released'
          this.audit(aggregate, COMMERCE_ACTOR, 'group.hold-expired', group.id)
          count++
        }
        return count
      })
    return released
  }

  /**
   * O pagamento entregue confirma a vaga reservada, sob a trava da turma, sem passar da lotação
   * (decisões preservadas 8 e 21). A vaga ganha o acesso local do ingresso: só os encontros
   * comprados, até o fim da continuidade da compra (decisão preservada 10). Reentrega devolve a
   * mesma confirmação; pagamento sem lugar volta como revisão, com o motivo, e nada é gravado.
   */
  async confirmPurchasedSeat(input: {
    holdId: string
    cohortId: string
    occurrenceIds: readonly string[]
    purchase: Omit<LiveSeatPurchase, 'confirmedAt'>
    /** O perfil da compra, quando ela é de um perfil: precisa ser o da vaga reservada. */
    profileId?: string | null
  }): Promise<
    | { kind: 'confirmed'; enrollmentId: string; grantIds: string[] }
    | { kind: 'review'; reason: string }
  > {
    return this.repository.transaction(input.cohortId, (aggregate) => {
      const now = this.clock().getTime()
      const enrollment = aggregate.enrollments.find((item) => item.id === input.holdId)
      if (enrollment?.source !== 'purchase' || !enrollment.hold)
        return {
          kind: 'review' as const,
          reason: 'A vaga reservada desta compra não foi encontrada.',
        }
      if (input.profileId && enrollment.learnerId !== input.profileId)
        return { kind: 'review' as const, reason: 'A vaga reservada é de outro perfil.' }
      // Pagamento que chega com a turma já cancelada pela formação: nunca vira vaga (a reentrega
      // de uma vaga já confirmada segue devolvendo a mesma confirmação).
      if (aggregate.cohort.formation?.state === 'canceled' && enrollment.status !== 'active')
        return {
          kind: 'review' as const,
          reason:
            'A turma foi cancelada por não juntar o mínimo de crianças: o valor volta ao pagador.',
        }
      const sessions = aggregate.sessions.filter((session) =>
        input.occurrenceIds.includes(session.occurrenceId),
      )
      if (!sessions.length || sessions.length !== new Set(input.occurrenceIds).size)
        return { kind: 'review' as const, reason: 'Os encontros comprados não são desta turma.' }
      const decision = liveSeatConfirmation({
        enrollment,
        operationId: input.purchase.operationId,
        capacity: aggregate.cohort.capacity,
        occupiedByOthers: this.occupiedSeats(aggregate, now, enrollment.id),
        now,
      })
      if (decision.kind === 'review') return decision
      if (decision.kind === 'already-confirmed')
        return {
          kind: 'confirmed' as const,
          enrollmentId: enrollment.id,
          grantIds: aggregate.grants
            .filter((grant) => grant.enrollmentId === enrollment.id)
            .map((grant) => grant.id),
        }
      enrollment.status = 'active'
      enrollment.purchase = { ...input.purchase, confirmedAt: new Date(now).toISOString() }
      const grantIds: string[] = []
      for (const session of sessions) {
        const endsAt =
          validDate(input.purchase.continuationEndsAt) > validDate(session.startsAt)
            ? input.purchase.continuationEndsAt
            : session.accessEndsAt
        const grant = {
          id: this.id(),
          enrollmentId: enrollment.id,
          sessionId: session.id,
          startsAt: session.startsAt,
          endsAt,
          revokedAt: null,
        }
        aggregate.grants.push(grant)
        grantIds.push(grant.id)
      }
      this.audit(aggregate, COMMERCE_ACTOR, 'enrollment.confirmed-by-purchase', enrollment.id)
      return { kind: 'confirmed' as const, enrollmentId: enrollment.id, grantIds }
    })
  }

  async revoke(actor: LiveActor, enrollmentId: string) {
    this.requireStaff(actor)
    const found = await this.repository.findByEnrollment(enrollmentId)
    if (!found) throw new LiveNotFoundError()
    const enrollment = await this.repository.transaction(found.cohort.id, (aggregate) => {
      const item = aggregate.enrollments.find((entry) => entry.id === enrollmentId)
      if (!item) throw new LiveNotFoundError()
      item.status = 'revoked'
      for (const grant of aggregate.grants.filter((grant) => grant.enrollmentId === item.id))
        grant.revokedAt ??= this.clock().toISOString()
      for (const occurrence of aggregate.occurrences) {
        const participant = occurrence.participants.find(
          (participant) => participant.learnerId === item.learnerId,
        )
        if (participant) {
          participant.admission = 'removed'
          participant.turnGranted = false
          participant.muteEpoch++
          occurrence.version++
        }
      }
      this.audit(aggregate, actor, 'enrollment.revoked', item.id)
      return item
    })
    for (const occurrence of found.occurrences)
      await this.options.onPermissionsChanged?.(occurrence.id)
    return enrollment
  }

  /** Children's names and family accounts: admins, or the teachers assigned to this cohort. */
  private seesRoster(actor: LiveActor, cohort: LiveCohort) {
    return (
      isLiveTeam(actor) &&
      (actor.admin === true || !!liveEducatorScope(cohort, actor.id, this.clock().getTime()))
    )
  }

  async enrollments(actor: LiveActor, cohortId: string) {
    this.requireTeam(actor)
    const aggregate = await this.repository.findCohort(cohortId)
    if (!aggregate || !this.seesRoster(actor, aggregate.cohort)) throw new LiveNotFoundError()
    return { enrollments: aggregate.enrollments }
  }

  /**
   * Admin: the cohorts of the platform (`audience`, from the course) and every LIVE course of
   * it, to pick one for a new cohort. Child/parents: discovery (open cohorts) + own seats, with
   * the courses of those cohorts (published lessons only). Old script cohorts never appear.
   */
  async catalog(
    actor: LiveActor,
    mode: 'learner' | 'parents' | 'admin' = 'learner',
    page: { cursor?: string; limit?: number; audience?: 'adult' | 'kids' } = {},
  ) {
    if (mode === 'admin') this.requireStaff(actor)
    if (mode === 'parents' && actor.id !== actor.accountId)
      throw new LiveAccessError('Entre com a conta do responsável.')
    const limit = page.limit ?? 20
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 50 ||
      (page.cursor && !UUID.test(page.cursor)) ||
      (page.audience !== undefined && page.audience !== 'adult' && page.audience !== 'kids')
    )
      throw new ValidationError('Página de oficinas inválida.')
    const parentAuthority = mode === 'parents' ? this.options.parentAuthority : undefined
    if (mode === 'parents' && !parentAuthority) throw new LiveUnavailableError()
    const window = parentAuthority?.begin(actor)
    let guardedProfileIds: string[] = [],
      ownAdult = false
    if (parentAuthority && window) {
      await parentAuthority.session(actor, window)
      guardedProfileIds = await parentAuthority.profiles(actor, window)
      if (actor.sessionKind === 'regular') {
        await parentAuthority.session(actor, window, true)
        ownAdult = true
      }
    }
    // The live courses of the platform (few): the admin picks one; discovery needs it PUBLISHED.
    const liveCourses =
      (await this.options.courses?.listLiveCourses({ audience: page.audience })) ?? []
    const discoverable = new Set(
      liveCourses.filter((course) => course.status === 'published').map((course) => course.id),
    )
    const rows = await this.repository.listCohorts(
      {
        actor,
        mode,
        cursor: page.cursor,
        limit: limit + 1,
        audience: page.audience,
        discoverableCourseIds: [...discoverable],
        guardedProfileIds,
        ownAdult,
      },
      window,
    )
    const all = rows.slice(0, limit)
    const nextCursor = rows.length > limit ? all.at(-1)!.cohort.id : null
    const qualifiedProfiles = new Set(guardedProfileIds)
    const ownAdultSeats = new Set(
      all
        .filter((item) => item.cohort.course?.audience === 'adult')
        .flatMap((item) =>
          item.enrollments
            .filter(
              (enrollment) =>
                ownAdult && enrollment.accountId === actor.id && enrollment.learnerId === actor.id,
            )
            .map((enrollment) => enrollment.id),
        ),
    )
    const own = (enrollment: LiveEnrollment) =>
      mode === 'parents'
        ? (enrollment.learnerId !== null && qualifiedProfiles.has(enrollment.learnerId)) ||
          ownAdultSeats.has(enrollment.id)
        : enrollment.accountId === actor.accountId && enrollment.learnerId === actor.id
    const visible =
      mode === 'admin'
        ? all
        : all.filter(
            (item) =>
              (item.cohort.status === 'open' &&
                item.cohort.courseId !== undefined &&
                item.cohort.courseId !== null &&
                discoverable.has(item.cohort.courseId)) ||
              item.enrollments.some(own) ||
              (actor.staff && item.cohort.teacherIds.includes(actor.id)),
          )
    const visibleCourses = new Set(visible.map((item) => item.cohort.courseId))
    const courses =
      mode === 'admin' ? liveCourses : liveCourses.filter((course) => visibleCourses.has(course.id))
    const fresh = new Map(courses.map((course) => [course.id, course]))
    const titles = new Map(
      courses.flatMap((course) => course.lessons.map((lesson) => [lesson.id, lesson.title])),
    )
    // The cohort keeps a course summary from its creation; the catalog shows the current one.
    const cohortOf = ({ cohort }: LiveCohortAggregate): LiveCohort => {
      const course = cohort.courseId ? fresh.get(cohort.courseId) : undefined
      return course
        ? {
            ...cohort,
            course: {
              id: course.id,
              slug: course.slug,
              title: course.title,
              audience: course.audience,
            },
          }
        : cohort
    }
    const listedAt = this.clock().getTime()
    const summaries = (aggregate: LiveCohortAggregate) =>
      sessionSummaries(aggregate, listedAt, titles)
    if (mode === 'admin')
      return this.publicIdentities.catalog({
        nextCursor,
        courses: courses.map(courseSummary),
        programs: [],
        cohorts: all.map(cohortOf),
        sessions: all.flatMap(summaries),
        // Staff not assigned to a cohort does not see that cohort's children or families.
        enrollments: all.flatMap((item) =>
          this.seesRoster(actor, item.cohort) ? item.enrollments : [],
        ),
      } satisfies LiveCatalogView)
    const result = await this.publicIdentities.catalog({
      nextCursor,
      courses: courses.map(courseSummary),
      programs: [],
      cohorts: visible.map((item) => publicLiveCohort(cohortOf(item))),
      // Discovery can include public offers; the personal agenda requires a seat
      // or an assigned teacher. Expired grants remain visible as lesson history.
      sessions: visible
        .filter(
          (item) =>
            (actor.staff && item.cohort.teacherIds.includes(actor.id)) ||
            (item.cohort.status !== 'draft' &&
              item.enrollments.some(
                (enrollment) => own(enrollment) && enrollment.status === 'active',
              )),
        )
        .flatMap((item) => {
          const rows = summaries(item)
          // "Você esteve" (Mesa da família, lote 4): só na agenda do ADULTO, na turma adulta em
          // que ele tem a vaga; a criança (Kids) e a vitrine da família não ganham o campo.
          const ownAdultSeat =
            mode === 'learner' &&
            item.cohort.course?.audience === 'adult' &&
            item.enrollments.some((enrollment) => own(enrollment) && enrollment.status === 'active')
          return ownAdultSeat
            ? rows.map((row) => ({
                ...row,
                attended: liveSessionAttendance(actor.id, row.id, item.occurrences),
              }))
            : rows
        }),
      enrollments: visible.flatMap((item) =>
        item.enrollments.filter(own).map(publicLiveEnrollment),
      ),
      // A família vê a evidência de cada vaga dela: encontros em que a criança esteve e partes
      // conduzidas com ela na sala (a conclusão e o XP continuam únicos, por aula e curso).
      ...(mode === 'parents'
        ? {
            evidence: visible.flatMap((item) =>
              item.enrollments
                .filter(own)
                .flatMap((enrollment) =>
                  liveEnrollmentEvidence(enrollment, item.sessions, item.occurrences),
                ),
            ),
            offers: visible.flatMap((item) => {
              const course = item.cohort.courseId ? fresh.get(item.cohort.courseId) : undefined
              return this.cohortOffer(
                item,
                discoverable,
                listedAt,
                course && !course.allAges ? (course.ageBand ?? null) : null,
              )
            }),
          }
        : {}),
    } satisfies LiveCatalogView)
    window?.assertCurrent()
    return result
  }

  /** Pure authorization over a loaded aggregate (no I/O): who is this actor in this lesson? */
  contextFor(actor: LiveActor, aggregate: LiveCohortAggregate, sessionId: string): LiveContext {
    const session = aggregate.sessions.find((item) => item.id === sessionId)
    const occurrence = aggregate.occurrences.find((item) => item.id === session?.occurrenceId)
    // An old script cohort (no live course) was archived by 0114 and is ignored everywhere.
    if (!session || !occurrence || !aggregate.cohort.courseId) throw new LiveNotFoundError()
    // Quem é da equipe da turma, com o escopo vigente (conduzir ou ajudar), entra como professora.
    if (isLiveTeam(actor) && liveEducatorScope(aggregate.cohort, actor.id, this.clock().getTime()))
      return { aggregate, session, occurrence, enrollment: null, grant: null, role: 'teacher' }
    const enrollment = aggregate.enrollments.find(
      (item) =>
        // A vaga da escola (E-5) é do PERFIL: a conta dela é a escola, e o aluno entra pelo crachá
        // (sessão sem conta) ou pelo perfil de casa. O perfil autenticado é que casa.
        (item.accountId === actor.accountId || item.source === 'institution') &&
        item.learnerId === actor.id &&
        item.status === 'active',
    )
    const grant = aggregate.grants.find(
      (item) => item.enrollmentId === enrollment?.id && item.sessionId === sessionId,
    )
    if (!enrollment || !grant || aggregate.cohort.status === 'draft') throw new LiveNotFoundError()
    return { aggregate, session, occurrence, enrollment, grant, role: 'learner' }
  }

  /** Unlocked snapshot read (one pool connection, no lock held by the caller). */
  cohortForSession(sessionId: string): Promise<LiveCohortAggregate | null> {
    return this.repository.findBySession(sessionId)
  }

  async courseAudience(courseId: string) {
    return (await this.requireCourses().findCourse(courseId))?.audience ?? null
  }

  /** A Studio block of the PUBLISHED lesson (the live project seed and curation). */
  async studioBlock(lessonId: string, blockId: string): Promise<LiveStudioBlockRecord | null> {
    return (await this.options.courses?.studioBlock(lessonId, blockId)) ?? null
  }

  /** The room of ONE encounter (never the other encounters of the cohort). */
  async requireContext(actor: LiveActor, sessionId: string): Promise<LiveContext> {
    const aggregate = await this.repository.findRoom({ sessionId })
    if (!aggregate) throw new LiveNotFoundError()
    return this.contextFor(actor, aggregate, sessionId)
  }

  assertAvailable(context: LiveContext) {
    if (context.role === 'teacher') return
    const grant = context.grant
    if (
      !grant ||
      lessonAccess(grant.startsAt, grant.endsAt, this.clock(), grant.revokedAt !== null) !==
        'available'
    )
      throw new LiveAccessError()
  }

  /**
   * Before the lesson opens, a child with a valid (not yet started) grant may already wait in
   * the reception during the 15 minutes the teacher can open it. Nothing else opens early.
   */
  private inLobbyWindow(context: LiveContext, now: Date): boolean {
    const { grant, occurrence } = context
    if (context.role !== 'learner' || !grant) return false
    return (
      lessonAccess(grant.startsAt, grant.endsAt, now, grant.revokedAt !== null) === 'scheduled' &&
      now.getTime() >= validDate(occurrence.startsAt) - LIVE_LOBBY_EARLY_MS &&
      now.getTime() < validDate(occurrence.hardEndsAt)
    )
  }

  private view(actor: LiveActor, context: LiveContext): LiveRoomView {
    const now = this.clock()
    const { session, aggregate, role, grant } = context
    const status =
      role === 'teacher'
        ? 'available'
        : lessonAccess(
            grant?.startsAt ?? session.startsAt,
            grant?.endsAt ?? session.accessEndsAt,
            now,
            grant?.revokedAt !== null,
          )
    const canOpen = status === 'available'
    const early = !canOpen && this.inLobbyWindow(context, now)
    const occurrence = structuredClone(context.occurrence)
    const supervision = supervisionStatus(occurrence.teachers, now)
    const participant = occurrence.participants.find((item) => item.learnerId === actor.id)
    const admitted = role === 'teacher' || participant?.admission === 'admitted'
    occurrence.recording.storageKey = null
    // Counted before the participants are reduced to her own row: the number goes, never who.
    const presentCount =
      role === 'learner' && (canOpen || early)
        ? classmatesPresent(context.occurrence.participants, actor.id, now)
        : undefined
    if (
      occurrence.guidance &&
      (validDate(occurrence.guidance.expiresAt) <= now.getTime() ||
        (role === 'learner' &&
          occurrence.guidance.learnerId !== null &&
          occurrence.guidance.learnerId !== actor.id))
    )
      occurrence.guidance = null
    if (role === 'learner') {
      occurrence.teachers = {}
      occurrence.participants = participant ? [participant] : []
      // A pergunta só para quem conduz chega só a quem a escreveu (e à equipe).
      occurrence.messages =
        admitted && canOpen
          ? occurrence.messages.filter(
              (message) =>
                !message.removed && (message.toTeacher !== true || message.authorId === actor.id),
            )
          : []
    }
    // An unpublished recording (under review) never shows its Vimeo link or chapters to a child.
    if (role === 'learner' && !occurrence.recording.published) {
      delete occurrence.recording.vimeo
      delete occurrence.recording.chapters
    }
    // The lesson of the encounter opens through the regular lesson routes (null when expired).
    const lesson =
      canOpen && aggregate.cohort.courseId && aggregate.cohort.course && session.lessonId
        ? {
            courseId: aggregate.cohort.courseId,
            courseSlug: aggregate.cohort.course.slug,
            lessonId: session.lessonId,
          }
        : null
    const reception =
      (canOpen || early) &&
      ['lobby', 'live'].includes(occurrence.state) &&
      now.getTime() < validDate(occurrence.hardEndsAt) &&
      participant?.admission !== 'removed'
    const usesMedia = liveDeliveryUsesMedia(liveDeliveryModeOf(aggregate.cohort))
    return {
      session: summary(session, now.getTime(), occurrence, aggregate),
      cohort: publicLiveCohort(aggregate.cohort),
      lesson,
      access: {
        startsAt: grant?.startsAt ?? session.startsAt,
        endsAt: grant?.endsAt ?? session.accessEndsAt,
        status,
        canOpen,
        canJoinMedia:
          usesMedia &&
          canOpen &&
          admitted &&
          occurrenceIsOpen(occurrence, now) &&
          supervision === 'present',
        canWatchRecording: canOpen && recordingPublished(aggregate, session.id, now.getTime()),
        canEnterLobby: reception,
      },
      occurrence: canOpen || early ? occurrence : null,
      recordings: canOpen
        ? aggregate.occurrences
            .filter(
              (item) =>
                item.sessionId === session.id &&
                (item.recording.storageKey || item.recording.vimeo) &&
                ['review', 'ready'].includes(item.recording.state) &&
                (role === 'teacher' || item.recording.published) &&
                !recordingExpired(item.recording, now.getTime()),
            )
            .sort((a, b) => validDate(b.startsAt) - validDate(a.startsAt))
            .map((item) => recordingSummary(item))
        : [],
      role,
      actorId: actor.id,
      supervision,
      serverTime: now.toISOString(),
      // Onsite: no broadcast at all (the room never offers media).
      mediaReady: usesMedia && this.options.mediaReady === true,
      ...(presentCount === undefined ? {} : { presentCount }),
      // Only the teacher sees why the encounter records or not (never who is missing).
      ...(role === 'teacher'
        ? { recordingGate: liveRecordingGate(aggregate.cohort, aggregate.enrollments) }
        : {}),
    }
  }

  private overdue(occurrence: LiveOccurrence, now = this.clock()) {
    return (
      ['live', 'lobby', 'scheduled'].includes(occurrence.state) &&
      validDate(occurrence.hardEndsAt) <= now.getTime()
    )
  }

  async room(actor: LiveActor, sessionId: string) {
    let context = await this.requireContext(actor, sessionId)
    if (this.overdue(context.occurrence)) {
      await this.endExpiredOccurrence(context.occurrence.id)
      context = await this.requireContext(actor, sessionId)
    }
    const view = this.view(actor, context)
    // Only the team learns that the lesson was published again after the plan was pinned.
    const plan = context.session.contentPlan
    if (view.role === 'teacher' && plan)
      view.contentPlanStale = liveContentPlanStale(plan, await this.publishedLesson(plan.lessonId))
    return this.publicIdentities.room(view)
  }

  /**
   * Help asked from a live workshop (proposta Família, Etapa 4; decisão preservada 20): the
   * origin is valid only for a child with an active seat and a current grant for this encounter,
   * in an open cohort, and goes to the team of the encounter (who conducts it, else the first
   * teacher of the cohort). Null = not this child's workshop now: the caller refuses.
   * `institutionId` is the school that owns the cohort (F2 da P1-14): the help then belongs to the
   * school and its educator answers it in the Escola app; null = an official workshop.
   */
  async workshopHelpOrigin(learnerId: string, occurrenceId: string) {
    const aggregate = await this.repository.findByOccurrence(occurrenceId)
    if (!aggregate?.cohort.courseId || aggregate.cohort.status === 'draft') return null
    const occurrence = aggregate.occurrences.find((item) => item.id === occurrenceId)
    if (!occurrence || occurrence.state === 'cancelled') return null
    const session = aggregate.sessions.find((item) => item.id === occurrence.sessionId)
    const enrollment = aggregate.enrollments.find(
      (item) => item.learnerId === learnerId && item.status === 'active',
    )
    const now = this.clock().getTime()
    const grant =
      session &&
      enrollment &&
      aggregate.grants.find(
        (item) =>
          item.enrollmentId === enrollment.id &&
          item.sessionId === session.id &&
          !item.revokedAt &&
          validDate(item.startsAt) <= now &&
          now < validDate(item.endsAt),
      )
    const educatorId = occurrence.conductorId ?? aggregate.cohort.teacherIds[0] ?? null
    if (!session || !grant || !educatorId) return null
    return {
      educatorId,
      institutionId:
        aggregate.cohort.owner?.kind === 'institution'
          ? aggregate.cohort.owner.institutionId
          : null,
      courseId: aggregate.cohort.courseId,
      lessonId: session.lessonId ?? null,
      title: text(`Oficina · ${aggregate.cohort.title}`, 160),
    }
  }

  /**
   * The content plan of an encounter for the team: the pinned plan, the lesson as published now
   * and whether it changed since. Administration or a teacher of the cohort.
   */
  async contentPlan(actor: LiveActor, sessionId: string) {
    this.requireTeam(actor)
    const aggregate = await this.repository.findBySession(sessionId)
    if (!aggregate?.cohort.courseId || !this.seesRoster(actor, aggregate.cohort))
      throw new LiveNotFoundError()
    const session = aggregate.sessions.find((item) => item.id === sessionId)
    if (!session?.lessonId) throw new LiveNotFoundError()
    const published = await this.publishedLesson(session.lessonId, true)
    const plan = session.contentPlan ?? null
    return {
      sessionId,
      lessonId: session.lessonId,
      plan,
      published,
      stale: plan ? liveContentPlanStale(plan, published) : false,
    }
  }

  /**
   * Explicit revision of an encounter's plan (admin, audited): pins the parts chosen on the lesson
   * as it is published now. Never while the encounter is in the reception or live, so what the
   * children are doing does not change under them. A replacement keeps the plan of its session.
   */
  async setContentPlan(
    actor: LiveActor,
    sessionId: string,
    parts: readonly LiveContentPlanChoice[] | null | undefined,
  ) {
    this.requireAdmin(actor)
    const ref = await this.requireRef(sessionId)
    if (!ref.lessonId) throw new ValidationError('Esta turma antiga não tem aula por encontro.')
    const plan = await this.pinContentPlan(ref.lessonId, parts)
    return this.repository.transaction(ref.cohortId, (aggregate) => {
      const session = aggregate.sessions.find((item) => item.id === sessionId)
      if (!session) throw new LiveNotFoundError()
      if (session.lessonId !== plan.lessonId)
        throw new LiveConflictError('A aula deste encontro mudou. Abra o plano de novo.')
      const occurrence = aggregate.occurrences.find((item) => item.id === session.occurrenceId)
      if (occurrence && ['lobby', 'live'].includes(occurrence.state))
        throw new LiveConflictError('Encerre o encontro antes de trocar o plano.')
      session.contentPlan = plan
      this.audit(aggregate, actor, 'session.content-plan', sessionId)
      return { sessionId, lessonId: plan.lessonId, plan, stale: false }
    })
  }

  /** Separate from recording: a slow recorder never delays the end of a class. */
  async reconcileDeadlines(): Promise<void> {
    const ids = await this.repository.overdueOccurrences(this.clock())
    for (const id of ids) await this.endExpiredOccurrence(id)
    // Reservas de compra vencidas: no máximo uma varredura por minuto (elas já não ocupam lugar).
    const now = this.clock().getTime()
    if (now - this.lastHoldSweep >= 60_000) {
      this.lastHoldSweep = now
      // Independentes: a falha de uma não impede a outra; o primeiro erro sobe para o log.
      const results = await Promise.allSettled([
        this.releaseExpiredHolds(),
        this.reconcileFormations(),
      ])
      const failed = results.find((result) => result.status === 'rejected')
      if (failed) throw failed.reason
    }
  }

  private async endExpiredOccurrence(id: string): Promise<void> {
    let changed: boolean
    try {
      changed = await this.endExpired(id)
    } catch (error) {
      if (error instanceof LiveNotFoundError) return
      throw error
    }
    if (changed) await this.options.onPermissionsChanged?.(id)
  }

  private endExpired(id: string): Promise<boolean> {
    return this.repository.roomTransaction({ occurrenceId: id }, (aggregate) => {
      const occurrence = aggregate.occurrences.find((item) => item.id === id)
      if (!occurrence || !this.overdue(occurrence)) return false
      // An encounter that never happened is cancelled (and can get a replacement);
      // reception and live calls are ended.
      const action =
        occurrence.state === 'scheduled' ? 'room.deadline-cancelled' : 'room.deadline-ended'
      occurrence.state = occurrence.state === 'scheduled' ? 'cancelled' : 'ended'
      occurrence.version++
      occurrence.guidance = null
      for (const participant of occurrence.participants) {
        participant.turnGranted = false
        participant.muteEpoch++
      }
      aggregate.audit.push({
        id: this.id(),
        actorId: aggregate.cohort.teacherIds[0]!,
        action,
        targetId: id,
        createdAt: this.clock().toISOString(),
      })
      return true
    })
  }

  /**
   * Writes of ONE encounter: the cohort lock, then only this encounter is loaded and persisted.
   * Authorization happens on the locked snapshot.
   */
  private async mutateRoom<T>(
    actor: LiveActor,
    sessionId: string,
    mutate: (context: LiveContext) => T | Promise<T>,
  ) {
    return this.repository.roomTransaction(
      { sessionId },
      async (aggregate) => mutate(this.contextFor(actor, aggregate, sessionId)),
      actor.accountId,
    )
  }

  private async mutateRoomView(
    actor: LiveActor,
    sessionId: string,
    mutate: (context: LiveContext) => LiveRoomView | Promise<LiveRoomView>,
  ): Promise<LiveRoomView> {
    const view = await this.mutateRoom(actor, sessionId, mutate)
    return this.publicIdentities.room(view)
  }

  private async requireRef(sessionId: string) {
    const ref = await this.repository.sessionRef(sessionId)
    if (!ref) throw new LiveNotFoundError()
    return ref
  }

  private operational(context: LiveContext, allowLobby = false) {
    const now = this.clock()
    if (!(allowLobby && this.inLobbyWindow(context, now))) this.assertAvailable(context)
    const { occurrence } = context
    if (
      ['ended', 'cancelled'].includes(occurrence.state) ||
      now.getTime() >= validDate(occurrence.hardEndsAt)
    )
      throw new LiveConflictError('Este encontro já terminou.')
    if (allowLobby) {
      if (!['lobby', 'live'].includes(occurrence.state))
        throw new LiveConflictError('A professora ainda não abriu a sala.')
    } else if (!occurrenceIsOpen(occurrence, now))
      throw new LiveConflictError('O encontro ainda não começou.')
  }

  private participation(
    actor: LiveActor,
    context: LiveContext,
    deviceId: string,
  ): LiveParticipation {
    const participant = context.occurrence.participants.find((item) => item.learnerId === actor.id)
    if (!participant || participant.deviceId !== deviceId || participant.admission === 'removed')
      throw new LiveConflictError(
        'O encontro está aberto em outro aparelho ou sua entrada precisa ser autorizada.',
      )
    return participant
  }

  async join(actor: LiveActor, sessionId: string, request: LiveJoinRequest) {
    // As chaves dos pais são lidas fora da trava da turma (outra tabela, outra consulta).
    const controls =
      !isLiveTeam(actor) && this.options.parentControls
        ? await this.options.parentControls.liveControls(actor.id)
        : null
    const room = await this.mutateRoomView(actor, sessionId, (context) => {
      this.operational(context, true)
      const { occurrence, role } = context
      if (role === 'teacher') occurrence.teachers[actor.id] = this.clock().toISOString()
      else {
        let participant = occurrence.participants.find((item) => item.learnerId === actor.id)
        if (participant?.admission === 'removed')
          throw new LiveAccessError('A professora precisa autorizar sua volta à sala.')
        if (participant && participant.deviceId !== request.deviceId && !request.takeover)
          throw new LiveConflictError('Use “Continuar aqui” para trocar de aparelho.')
        if (participant && participant.deviceId !== request.deviceId) {
          participant.deviceId = request.deviceId
          participant.turnGranted = false
          participant.muteEpoch++
          this.audit(context.aggregate, actor, 'participation.takeover', occurrence.id)
        }
        if (!participant) {
          participant = {
            learnerId: actor.id,
            displayName:
              context.aggregate.cohort.course?.audience === 'adult'
                ? firstName(context.enrollment?.learnerName ?? actor.name)
                : actor.name.trim() || 'Criador(a)',
            deviceId: request.deviceId,
            admission: 'waiting',
            joinedAt: this.clock().toISOString(),
            seenAt: this.clock().toISOString(),
            handAt: null,
            helpAt: null,
            microphoneLocked: false,
            cameraLocked: false,
            turnGranted: false,
            muteEpoch: 0,
          }
          occurrence.participants.push(participant)
        }
        // Sala de aula online da escola (E-6): a câmera dos alunos fica desligada.
        if (liveIsClassroom(context.aggregate.cohort)) participant.cameraLocked = true
        if (context.aggregate.cohort.course?.audience !== 'adult')
          participant.displayName = actor.name.trim() || 'Criador(a)'
        participant.seenAt = this.clock().toISOString()
        // Voz desligada pelo responsável: microfone trancado, sem vez de falar (a cada entrada).
        if (controls && !controls.voice) {
          participant.parentVoiceOff = true
          participant.microphoneLocked = true
          if (participant.turnGranted) {
            participant.turnGranted = false
            participant.muteEpoch++
          }
        } else if (controls && participant.parentVoiceOff) {
          participant.parentVoiceOff = false
          participant.microphoneLocked = false
        }
      }
      occurrence.version++
      return this.view(actor, context)
    })
    await this.options.onPermissionsChanged?.(room.occurrence?.id ?? '')
    return room
  }

  /**
   * Presence plus what the child is doing: the part of the lesson she is in (`sectionId`) and
   * the parts she already completed (`completedSectionIds`, from the real lesson progress), for
   * the teacher's cards. Section ids must be parts of the PUBLISHED lesson.
   */
  async heartbeat(
    actor: LiveActor,
    sessionId: string,
    deviceId: string,
    activity?: LiveActivityReport,
  ) {
    const report = activity ? this.activityReport(activity) : null
    // One read of this encounter, no lock: most beats change nothing but presence.
    const context = await this.requireContext(actor, sessionId)
    this.operational(context, true)
    if (report && (report.sectionId || report.completedSectionIds?.length)) {
      const known = new Set((await this.sessionSections(context.session)) ?? [])
      if (
        (report.sectionId && !known.has(report.sectionId)) ||
        report.completedSectionIds?.some((id) => !known.has(id))
      )
        throw new ValidationError('Parte inválida para este encontro.')
    }
    const now = this.clock()
    const at = now.toISOString()
    const { occurrence } = context
    if (context.role === 'teacher') {
      if (presenceStale(occurrence.teachers[actor.id], now))
        await this.repository.touchPresence({
          occurrenceId: occurrence.id,
          actorId: actor.id,
          accountId: actor.accountId,
          at: now,
        })
      occurrence.teachers[actor.id] = at
      // Sala de aula online da escola (E-6): a vez de falar vencida sai, e o SFU recebe a revogação.
      if (
        occurrence.participants.some(
          (item) => item.turnGranted && !liveTurnActive(item, now.getTime()),
        )
      ) {
        const room = await this.mutateRoomView(actor, sessionId, (locked) => {
          for (const item of locked.occurrence.participants)
            if (item.turnGranted && !liveTurnActive(item, this.clock().getTime())) {
              item.turnGranted = false
              item.turnUntil = null
              item.muteEpoch++
            }
          locked.occurrence.version++
          return this.view(actor, locked)
        })
        await this.options.onPermissionsChanged?.(occurrence.id)
        return room
      }
      return this.publicIdentities.room(this.view(actor, context))
    }
    const participant = this.participation(actor, context, deviceId)
    const reporting = report !== null && participant.admission === 'admitted'
    if (reporting && !sameActivity(participant.activity, report))
      // What the child is doing changed: the occurrence document, under the cohort lock.
      return this.mutateRoomView(actor, sessionId, (locked) => {
        this.operational(locked, true)
        const current = this.participation(actor, locked, deviceId)
        current.seenAt = at
        if (current.admission === 'admitted') current.activity = { ...report, reportedAt: at }
        return this.view(actor, locked)
      })
    if (
      presenceStale(participant.seenAt, now) ||
      (reporting && presenceStale(participant.activity?.reportedAt, now))
    )
      await this.repository.touchPresence({
        occurrenceId: occurrence.id,
        actorId: actor.id,
        accountId: actor.accountId,
        at: now,
        activity: reporting,
      })
    participant.seenAt = at
    if (reporting && participant.activity) participant.activity.reportedAt = at
    return this.publicIdentities.room(this.view(actor, context))
  }

  /** The child's report, validated in shape (no I/O): parts are checked against the lesson. */
  private activityReport(
    activity: LiveActivityReport,
  ): Omit<LiveActivityReport, 'stepId'> & { stepId: null } {
    if (!isLiveSaveState(activity.saveState))
      throw new ValidationError('Estado de salvamento inválido.')
    // The old script steps are gone: a step id is never valid in a course encounter.
    if (activity.stepId) throw new ValidationError('Etapa inválida para este encontro.')
    const sectionId = activity.sectionId ?? null
    const completed = activity.completedSectionIds
    if (
      (sectionId !== null && (typeof sectionId !== 'string' || !UUID.test(sectionId))) ||
      (completed !== undefined &&
        (!Array.isArray(completed) ||
          completed.length > LIVE_SECTIONS_MAX ||
          new Set(completed).size !== completed.length ||
          completed.some((id) => typeof id !== 'string' || !UUID.test(id))))
    )
      throw new ValidationError('Parte inválida para este encontro.')
    return {
      stepId: null,
      saveState: activity.saveState,
      sectionId,
      ...(completed !== undefined ? { completedSectionIds: [...completed] } : {}),
    }
  }

  async request(
    actor: LiveActor,
    sessionId: string,
    deviceId: string,
    kind: 'hand' | 'help',
    raised: boolean,
  ) {
    return this.mutateRoomView(actor, sessionId, (context) => {
      this.operational(context)
      if (context.role !== 'learner') throw new LiveAccessError()
      if (supervisionStatus(context.occurrence.teachers, this.clock()) !== 'present')
        throw new LiveConflictError('Aguardando a professora reconectar.')
      const participant = this.participation(actor, context, deviceId)
      if (participant.admission !== 'admitted')
        throw new LiveAccessError('Aguarde a professora autorizar sua entrada.')
      const key = kind === 'hand' ? 'handAt' : 'helpAt'
      const requestedAt = raised ? (participant[key] ?? this.clock().toISOString()) : null
      if (participant[key] !== requestedAt) {
        participant[key] = requestedAt
        context.occurrence.version++
      }
      return this.view(actor, context)
    })
  }

  async chat(
    actor: LiveActor,
    sessionId: string,
    deviceId: string,
    raw: string,
    /** A pergunta só para quem conduz (só a criança marca; a equipe fala com a turma). */
    toTeacher = false,
  ) {
    const message = text(raw, 500)
    if (/(?:https?:\/\/|www\.|(?:^|\s)[a-z0-9-]+\.(?:com|net|org|br)(?:[\s/]|$))/i.test(message))
      throw new ValidationError('Use o espaço de materiais para compartilhar links e arquivos.')
    // Chave dos pais, conferida a cada mensagem da criança (vale na hora em que muda).
    if (
      !isLiveTeam(actor) &&
      this.options.parentControls &&
      !(await this.options.parentControls.liveControls(actor.id)).chat
    )
      throw new LiveAccessError(LIVE_CHAT_OFF_BY_PARENT_MESSAGE)
    return this.mutateRoomView(actor, sessionId, (context) => {
      this.operational(context)
      const { occurrence } = context
      if (supervisionStatus(occurrence.teachers, this.clock()) !== 'present')
        throw new LiveConflictError('Aguardando a professora reconectar.')
      if (context.role === 'learner') {
        const participant = this.participation(actor, context, deviceId)
        if (participant.admission !== 'admitted' || !occurrence.chatEnabled)
          throw new LiveAccessError('A conversa da turma está fechada agora.')
      }
      if (occurrence.messages.length >= 500)
        throw new LiveConflictError('A conversa atingiu o limite deste encontro.')
      if (
        occurrence.messages.filter(
          (item) =>
            item.authorId === actor.id &&
            validDate(item.createdAt) > this.clock().getTime() - 10_000,
        ).length >= 5
      )
        throw new LiveConflictError('Espere um pouquinho antes de enviar outra mensagem.')
      occurrence.messages.push({
        id: this.id(),
        authorId: actor.id,
        authorName:
          context.role === 'teacher' || context.aggregate.cohort.course?.audience === 'adult'
            ? firstName(actor.name)
            : actor.name.trim() || 'Criador(a)',
        role: context.role,
        text: message,
        createdAt: this.clock().toISOString(),
        removed: false,
        pinned: false,
        ...(toTeacher && context.role === 'learner' ? { toTeacher: true as const } : {}),
      })
      return this.view(actor, context)
    })
  }

  /**
   * Teacher commands. Only state transitions (start, end, open-lobby, cancel) check the room
   * version: every other command is idempotent and must not fail just because a hand was
   * raised or a child arrived. Moderation also works in the reception (lobby).
   */
  async control(
    actor: LiveActor,
    sessionId: string,
    expectedVersion: number | undefined,
    command: LiveControl,
  ) {
    if (command.kind === 'lower-hands' && command.before !== undefined) validDate(command.before)
    const ref = await this.requireRef(sessionId)
    // The parts of the PUBLISHED lesson, read before the cohort lock (never a second
    // connection while it is held) and fresh, for an old cohort without a content plan.
    const sections =
      (command.kind === 'start' || command.kind === 'open-section') && ref.lessonId
        ? await this.publishedSections(ref.lessonId, true)
        : null
    let rewards: RewardCandidate[] = []
    const room = await this.mutateRoomView(actor, sessionId, (context) => {
      if (context.role !== 'teacher')
        throw new LiveAccessError('Somente a professora desta turma pode conduzir a sala.')
      if (!liveEducatorCan(context.aggregate.cohort, actor.id, 'conduct', this.clock().getTime()))
        throw new LiveAccessError('Esta pessoa da equipe não conduz a sala desta turma.')
      // A pinned content plan wins over the publication of now (the encounter gives its plan).
      const parts = context.session.contentPlan
        ? liveContentPlanSectionIds(context.session.contentPlan)
        : sections
      const result = this.applyControl(actor, context, expectedVersion, command, parts)
      rewards = result.rewards
      return result.room
    })
    await this.options.onPermissionsChanged?.(room.occurrence?.id ?? '')
    await this.grantRewards(rewards)
    return room
  }

  /** Children received in a `live` encounter: the rewards port is told after the commit. */
  private receivedLive(context: LiveContext) {
    if (context.occurrence.state !== 'live') return new Set<string>()
    return new Set(
      context.occurrence.participants
        .filter((participant) => participant.admission === 'admitted')
        .map((participant) => participant.learnerId),
    )
  }

  private async grantRewards(candidates: RewardCandidate[]) {
    const rewards = this.options.liveRewards
    if (!rewards || !candidates.length) return
    const results = await Promise.allSettled(
      candidates.map((candidate) => rewards.encounterAttended(candidate)),
    )
    for (const result of results)
      if (result.status === 'rejected') this.options.onRewardsError?.(result.reason)
  }

  private applyControl(
    actor: LiveActor,
    context: LiveContext,
    expectedVersion: number | undefined,
    command: LiveControl,
    sections: string[] | null,
  ): { room: LiveRoomView; rewards: RewardCandidate[] } {
    const before = this.receivedLive(context)
    const room = this.applyCommand(actor, context, expectedVersion, command, sections)
    const { cohort } = context.aggregate
    const rewards: RewardCandidate[] = []
    for (const learnerId of this.receivedLive(context)) {
      if (before.has(learnerId) || !cohort.courseId || !cohort.course) continue
      const enrollment = context.aggregate.enrollments.find(
        (item) => item.learnerId === learnerId && item.status === 'active',
      )
      if (!enrollment) continue
      rewards.push({
        learnerId,
        accountId: enrollment.accountId,
        occurrenceId: context.occurrence.id,
        courseId: cohort.courseId,
        audience: cohort.course.audience,
      })
    }
    return { room, rewards }
  }

  private applyCommand(
    actor: LiveActor,
    context: LiveContext,
    expectedVersion: number | undefined,
    command: LiveControl,
    sections: string[] | null,
  ): LiveRoomView {
    const { occurrence } = context
    if (
      TRANSITIONS.has(command.kind) &&
      expectedVersion !== undefined &&
      occurrence.version !== expectedVersion
    )
      throw new LiveConflictError()
    if (['ended', 'cancelled'].includes(occurrence.state)) {
      if (
        (command.kind === 'end' && occurrence.state === 'ended') ||
        (command.kind === 'cancel' && occurrence.state === 'cancelled')
      )
        return this.view(actor, context)
      throw new LiveConflictError('Este encontro já terminou. Agende uma reposição.')
    }
    if (
      command.kind !== 'end' &&
      command.kind !== 'cancel' &&
      this.clock().getTime() >= validDate(occurrence.hardEndsAt)
    )
      throw new LiveConflictError('O horário deste encontro terminou.')
    if (
      ONSITE_REFUSED_CONTROLS.has(command.kind) &&
      !liveDeliveryUsesMedia(liveDeliveryModeOf(context.aggregate.cohort))
    )
      throw new LiveConflictError('Encontro presencial não tem microfone nem câmera.')
    switch (command.kind) {
      case 'suggest-step':
        // The old script steps are gone: the teacher conducts the parts (`open-section`).
        throw new ValidationError('Este encontro não tem etapas. Abra as partes da aula.')
      case 'open-lobby':
        if (occurrence.state !== 'scheduled') throw new LiveConflictError()
        if (this.clock().getTime() < validDate(occurrence.startsAt) - LIVE_LOBBY_EARLY_MS)
          throw new LiveConflictError('A sala de espera abre quinze minutos antes do encontro.')
        occurrence.state = 'lobby'
        break
      case 'start':
        if (
          !['scheduled', 'lobby'].includes(occurrence.state) ||
          this.clock().getTime() < validDate(occurrence.startsAt)
        )
          throw new LiveConflictError('O encontro só pode começar no horário agendado.')
        // The onsite encounter has no broadcast: it never waits for the media verification.
        if (
          liveDeliveryUsesMedia(liveDeliveryModeOf(context.aggregate.cohort)) &&
          !this.options.mediaReady
        )
          throw new LiveUnavailableError(
            'A transmissão precisa concluir a verificação operacional antes de iniciar uma turma.',
          )
        occurrence.state = 'live'
        // The recording follows whoever actually conducts this occurrence.
        occurrence.conductorId = actor.id
        {
          // The FIRST part of the published lesson opens with the encounter (chapter mark).
          const first = sections?.[0]
          occurrence.sections = { openedIds: first ? [first] : [], currentId: first ?? null }
          occurrence.marks = first ? [{ sectionId: first, at: this.clock().toISOString() }] : []
        }
        break
      case 'end':
        occurrence.state = 'ended'
        for (const participant of occurrence.participants) {
          participant.turnGranted = false
          participant.muteEpoch++
        }
        break
      case 'cancel':
        if (!['scheduled', 'lobby'].includes(occurrence.state))
          throw new LiveConflictError(
            'Só dá para cancelar um encontro que ainda não começou. Use Encerrar.',
          )
        occurrence.state = 'cancelled'
        occurrence.guidance = null
        for (const participant of occurrence.participants) {
          participant.turnGranted = false
          participant.muteEpoch++
        }
        break
      case 'speaking-mode':
        if (liveIsClassroom(context.aggregate.cohort) && command.mode === 'open')
          throw new LiveAccessError('Na sala de aula online, cada aluno fala na sua vez.')
        occurrence.speakingMode = command.mode
        for (const participant of occurrence.participants) {
          participant.turnGranted = false
          participant.muteEpoch++
        }
        break
      case 'chat':
        occurrence.chatEnabled = command.enabled
        break
      case 'guide': {
        if (
          command.learnerId &&
          !occurrence.participants.some(
            (participant) =>
              participant.learnerId === command.learnerId && participant.admission === 'admitted',
          )
        )
          throw new LiveNotFoundError()
        occurrence.guidance = {
          id: this.id(),
          target: command.target,
          learnerId: command.learnerId,
          expiresAt: new Date(this.clock().getTime() + 8_000).toISOString(),
        }
        break
      }
      case 'remove-message':
      case 'pin-message': {
        const message = occurrence.messages.find((item) => item.id === command.messageId)
        if (!message) throw new LiveNotFoundError()
        if (command.kind === 'remove-message') {
          message.removed = true
          message.text = ''
          message.pinned = false
        } else if (!message.removed) message.pinned = !message.pinned
        break
      }
      case 'open-section': {
        if (occurrence.state !== 'live')
          throw new LiveConflictError('As partes abrem com o encontro ao vivo.')
        if (!sections?.includes(command.sectionId)) throw new LiveNotFoundError()
        const control = occurrence.sections ?? { openedIds: [], currentId: null }
        // Reopening an already opened part only makes it current: no second chapter.
        if (!control.openedIds.includes(command.sectionId)) {
          control.openedIds = [...control.openedIds, command.sectionId]
          occurrence.marks = [
            ...(occurrence.marks ?? []),
            { sectionId: command.sectionId, at: this.clock().toISOString() },
          ]
        }
        control.currentId = command.sectionId
        occurrence.sections = control
        break
      }
      case 'admit-all':
        for (const participant of occurrence.participants)
          if (participant.admission === 'waiting') participant.admission = 'admitted'
        break
      default: {
        const participants =
          command.learnerId === null
            ? occurrence.participants
            : occurrence.participants.filter((item) => item.learnerId === command.learnerId)
        if (command.learnerId && participants.length === 0) throw new LiveNotFoundError()
        for (const participant of participants) {
          switch (command.kind) {
            case 'admit':
              participant.admission = 'admitted'
              break
            case 'remove':
              participant.admission = 'removed'
              participant.turnGranted = false
              participant.muteEpoch++
              break
            case 'grant-turn':
              if (participant.parentVoiceOff)
                throw new LiveAccessError(
                  'O responsável desta criança desligou a voz nas oficinas.',
                )
              if (participant.admission === 'admitted') {
                // Sala de aula online da escola (E-6): uma pessoa por vez, com prazo.
                if (liveIsClassroom(context.aggregate.cohort)) {
                  for (const other of occurrence.participants)
                    if (other !== participant && other.turnGranted) {
                      other.turnGranted = false
                      other.turnUntil = null
                      other.muteEpoch++
                    }
                  participant.turnUntil = new Date(
                    this.clock().getTime() + LIVE_CLASSROOM_TURN_MS,
                  ).toISOString()
                }
                participant.turnGranted = true
              }
              break
            case 'revoke-turn':
              participant.turnGranted = false
              participant.muteEpoch++
              break
            case 'mute':
              participant.muteEpoch++
              break
            case 'lower-hands':
              // A hand raised after the teacher's snapshot stays up.
              if (
                command.before === undefined ||
                (participant.handAt !== null &&
                  Date.parse(participant.handAt) <= Date.parse(command.before))
              )
                participant.handAt = null
              break
            case 'lock-microphone':
              participant.microphoneLocked = true
              participant.turnGranted = false
              participant.muteEpoch++
              break
            case 'unlock-microphone':
              if (participant.parentVoiceOff)
                throw new LiveAccessError(
                  'O responsável desta criança desligou a voz nas oficinas.',
                )
              participant.microphoneLocked = false
              break
            case 'lock-camera':
              participant.cameraLocked = true
              break
            case 'unlock-camera':
              if (liveIsClassroom(context.aggregate.cohort))
                throw new LiveAccessError(
                  'Na sala de aula online, a câmera dos alunos fica desligada.',
                )
              participant.cameraLocked = false
              break
          }
        }
      }
    }
    occurrence.teachers[actor.id] = this.clock().toISOString()
    occurrence.version++
    this.audit(context.aggregate, actor, `room.${command.kind}`, occurrence.id)
    return this.view(actor, context)
  }

  /** Media authorization of one actor over an already loaded snapshot (no I/O). */
  private mediaAccess(
    aggregate: LiveCohortAggregate,
    actor: LiveActor,
    occurrenceId: string,
    deviceId: string,
  ): LiveMediaAuthorization {
    const found = aggregate.occurrences.find((item) => item.id === occurrenceId)
    if (!found) throw new LiveNotFoundError()
    const context = this.contextFor(actor, aggregate, found.sessionId)
    if (context.occurrence.id !== occurrenceId) throw new LiveAccessError()
    this.operational(context)
    if (!liveDeliveryUsesMedia(liveDeliveryModeOf(aggregate.cohort)))
      throw new LiveUnavailableError('Encontro presencial não tem transmissão.')
    if (
      !this.options.mediaReady ||
      supervisionStatus(context.occurrence.teachers, this.clock()) !== 'present'
    )
      throw new LiveUnavailableError('A transmissão está aguardando supervisão.')
    const participation =
      context.role === 'learner' ? this.participation(actor, context, deviceId) : null
    if (participation?.admission !== undefined && participation.admission !== 'admitted')
      throw new LiveAccessError('Aguarde sua entrada ser autorizada.')
    return {
      role: context.role,
      actorId: actor.id,
      accountId: actor.accountId,
      sessionId: found.sessionId,
      occurrenceId,
      roomVersion: context.occurrence.version,
      participation,
      occurrence: context.occurrence,
      cohort: publicLiveCohort(aggregate.cohort),
      displayName:
        participation?.displayName ??
        aggregate.cohort.teacherNames?.[actor.id] ??
        firstName(actor.name),
    }
  }

  async authorizeMedia(actor: LiveActor, occurrenceId: string, deviceId: string) {
    const aggregate = await this.repository.findRoom({ occurrenceId })
    if (!aggregate) throw new LiveNotFoundError()
    const access = this.mediaAccess(aggregate, actor, occurrenceId, deviceId)
    const [projected] = await this.publicIdentities.media([access])
    if (!projected) throw new LiveUnavailableError('Identidade da sala indisponível.')
    return projected
  }

  /**
   * One cohort load per media poll or reconcile: every actor is judged on the same snapshot,
   * so a per-actor denial is a real denial, never a transient database error (which rejects
   * the whole call instead).
   */
  async authorizeMediaMany(
    occurrenceId: string,
    entries: { actor: LiveActor; deviceId: string }[],
  ): Promise<LiveMediaPublisherResult[]> {
    const aggregate = await this.repository.findRoom({ occurrenceId })
    const results: LiveMediaPublisherResult[] = entries.map(({ actor, deviceId }) => {
      try {
        if (!aggregate) throw new LiveNotFoundError()
        return {
          ok: true as const,
          access: this.mediaAccess(aggregate, actor, occurrenceId, deviceId),
        }
      } catch (error) {
        return { ok: false as const, error }
      }
    })
    const projected = await this.publicIdentities.media(
      results.flatMap((result) => (result.ok ? [result.access] : [])),
    )
    let offset = 0
    return results.map((result) => {
      if (!result.ok) return result
      const access = projected[offset++]
      if (!access) throw new LiveUnavailableError('Identidade da sala indisponível.')
      return { ok: true as const, access }
    })
  }

  async recording(actor: LiveActor, sessionId: string, occurrenceId?: string) {
    if (!this.options.currentActors || !actor.deliveryActor) throw new LiveUnavailableError()
    const window = new LiveOperationWindow(this.clock, actor.deliveryActor.sessionExpiresAt)
    const current = await this.options.currentActors.resolve(actor.deliveryActor)
    // CurrentLearningActor.checkedAt is the local capture timestamp. Use the actual
    // Auth frames for remote-clock duration accounting and the private admission echo.
    if (current.frames.kind === 'adult_account') window.narrow(current.frames.session)
    else {
      window.narrow(current.frames.study)
      window.narrow(current.frames.origin)
    }
    window.narrow(current.frames.lifecycle)
    window.narrow({ validUntil: current.validUntil })
    current.assertCurrent()
    const nativeActor: LiveActor = {
      ...actor,
      staff:
        current.kind === 'adult_account' &&
        new Set<string>(TEACHING_ROLES).has(current.currentRole),
      admin:
        current.kind === 'adult_account' &&
        new Set<string>(TEAM_ADMIN_ROLES).has(current.currentRole),
    }
    const aggregate = await this.repository.findRoom({ sessionId }, window)
    if (!aggregate) throw new LiveNotFoundError()
    let context: LiveContext
    if (current.kind === 'learner_profile') {
      if (
        current.identity.profileId !== actor.id ||
        current.actor.kind !== 'learner_profile' ||
        current.actor.actor.userId !== actor.accountId ||
        aggregate.cohort.course?.audience !== 'kids'
      )
        throw new LiveNotFoundError()
      const profileId = current.identity.profileId
      const session = aggregate.sessions.find((item) => item.id === sessionId),
        occurrence = aggregate.occurrences.find((item) => item.id === session?.occurrenceId),
        enrollment = aggregate.enrollments.find(
          (item) => item.learnerId === profileId && item.status === 'active',
        ),
        grant = aggregate.grants.find(
          (item) => item.enrollmentId === enrollment?.id && item.sessionId === sessionId,
        )
      if (!session || !occurrence || !enrollment || !grant || aggregate.cohort.status === 'draft')
        throw new LiveNotFoundError()
      // The seat belongs to the factual P. Historical billing A is preserved, never impersonated
      // by the current authorizer B and never used as the child's identity namespace.
      context = { aggregate, session, occurrence, enrollment, grant, role: 'learner' }
    } else {
      if (
        current.identity.accountId !== actor.id ||
        (aggregate.cohort.course?.audience !== 'adult' &&
          !(nativeActor.staff && aggregate.cohort.teacherIds.includes(actor.id)))
      )
        throw new LiveNotFoundError()
      context = this.contextFor(nativeActor, aggregate, sessionId)
    }
    this.assertAvailable(context)
    const occurrence = [...context.aggregate.occurrences]
      .filter(
        (item) =>
          item.sessionId === sessionId &&
          (!occurrenceId || item.id === occurrenceId) &&
          item.recording.storageKey &&
          (item.recording.published || context.role === 'teacher') &&
          !recordingExpired(item.recording, this.clock().getTime()),
      )
      .sort((left, right) => validDate(right.startsAt) - validDate(left.startsAt))[0]
    const recording = occurrence?.recording
    if (
      !occurrence ||
      !recording?.storageKey ||
      !['review', 'ready'].includes(recording.state) ||
      (!recording.published && context.role !== 'teacher')
    )
      throw new LiveNotFoundError()
    if (!recording.policySnapshot || recording.retainUntil !== recording.policySnapshot.retainUntil)
      throw new LiveUnavailableError('O prazo original da gravação não está qualificado.')
    window.assertCurrent()
    current.assertCurrent()
    return {
      storageKey: recording.storageKey,
      occurrenceId: occurrence.id,
      version: recording.version,
      expiresAt: new Date(
        Math.min(
          Date.parse(context.grant?.endsAt ?? context.session.accessEndsAt),
          Date.parse(recording.policySnapshot.retainUntil),
        ),
      ).toISOString(),
      retentionExpiresAt: recording.policySnapshot.retainUntil,
      actorSessionId:
        current.actor.kind === 'adult_account'
          ? current.actor.sessionId
          : current.actor.actor.sessionId,
      admissionUntil: window.validUntil,
      admissionCheckedAt: window.checkedAt,
    }
  }

  /** Internal-only: the coordinator must verify its durable job generation before calling. */
  async setRecordingState(
    occurrenceId: string,
    update: { state: Exclude<LiveRecordingState, 'ready' | 'purged'>; storageKey?: string | null },
  ) {
    return this.repository.roomTransaction({ occurrenceId }, (aggregate) => {
      const occurrence = aggregate.occurrences.find((item) => item.id === occurrenceId)
      if (!occurrence) throw new LiveNotFoundError()
      const recording = occurrence.recording
      // Deleted after the retention: a late recorder event never brings the footage back.
      if (recording.state === 'purged') return { ...recording }
      // The same state again (a recorder event replayed, a re-sync): nothing changes, no new
      // version (the children's replay positions are tied to it).
      if (
        recording.state === update.state &&
        (update.storageKey === undefined || update.storageKey === recording.storageKey) &&
        !recording.published
      )
        return { ...recording }
      // Published footage is immutable. New captures require a new occurrence/job.
      if (recording.published || recording.state === 'ready')
        throw new LiveConflictError('Esta gravação já foi revisada. Preserve a versão publicada.')
      if (
        update.storageKey !== undefined &&
        update.storageKey !== null &&
        (!update.storageKey.startsWith(`live/recordings/${occurrenceId}/`) ||
          update.storageKey.includes('..'))
      )
        throw new ValidationError('Gravação fora da área privada do encontro.')
      if (update.state === 'review' && !(update.storageKey ?? recording.storageKey))
        throw new LiveConflictError('A gravação precisa de um arquivo confirmado para revisão.')
      recording.state = update.state
      if (update.storageKey !== undefined) recording.storageKey = update.storageKey
      // An ACK never chooses today's mutable policy or extends the original deadline.
      if (
        ['starting', 'recording', 'processing', 'review'].includes(update.state) &&
        (!recording.policySnapshot ||
          recording.retainUntil !== recording.policySnapshot.retainUntil)
      )
        throw new LiveUnavailableError('A política original da gravação não está qualificada.')
      recording.published = false
      recording.version =
        Math.max(
          ...aggregate.occurrences
            .filter((item) => item.sessionId === occurrence.sessionId)
            .map((item) => item.recording.version),
        ) + 1
      return { ...recording }
    })
  }

  /**
   * Internal-only (the purge coordinator, after the retention): records what was deleted from the
   * private storage and from Vimeo. Both done = `purged` (nothing left to watch or to delete); a
   * failure only spaces the next attempt, it never gives up. Idempotent: a recording that is not
   * past its retention, or already purged, is left as it is.
   */
  async recordRecordingPurge(
    occurrenceId: string,
    outcome: { storageDeleted: boolean; vimeoDeleted: boolean; error: string | null },
  ) {
    return this.repository.roomTransaction({ occurrenceId }, (aggregate) => {
      const occurrence = aggregate.occurrences.find((item) => item.id === occurrenceId)
      if (!occurrence) throw new LiveNotFoundError()
      const recording = occurrence.recording
      const now = this.clock().getTime()
      if (!liveRecordingRetentionEnded(recording, now) || recording.state === 'purged')
        return { ...recording }
      const purge = { ...liveRecordingPurgeStart(recording) }
      if (outcome.storageDeleted) {
        purge.storage = 'done'
        recording.storageKey = null
      }
      if (outcome.vimeoDeleted && purge.vimeo === 'pending') {
        purge.vimeo = 'done'
        recording.vimeo = null
      }
      if (liveRecordingPurgeComplete(purge)) {
        recording.state = 'purged'
        recording.published = false
        recording.storageKey = null
        recording.vimeo = null
        delete recording.chapters
        recording.purge = {
          ...purge,
          nextAttemptAt: null,
          lastError: null,
          purgedAt: new Date(now).toISOString(),
        }
        return { ...recording }
      }
      recording.purge = liveRecordingPurgeFailure(
        purge,
        outcome.error ?? 'A remoção ficou incompleta.',
        now,
      )
      return { ...recording }
    })
  }

  /**
   * Publishing a reviewed recording also computes its CHAPTERS: each part opening (`marks`)
   * becomes a position in the video, discounting the pauses, from the segment timeline the
   * recorder confirmed. Without a timeline the recording is published without chapters.
   */
  async publishRecording(
    actor: LiveActor,
    sessionId: string,
    expectedVersion: number,
    published: boolean,
    occurrenceId?: string,
  ) {
    const ref = await this.requireRef(sessionId)
    const target = occurrenceId ?? ref.occurrenceId
    let segments: LiveRecordingSegmentTime[] | null = null
    if (published && this.options.recordingTimeline)
      try {
        segments = await this.options.recordingTimeline(target)
      } catch {
        segments = null
      }
    return this.mutateRoomView(actor, sessionId, (context) => {
      if (context.role !== 'teacher') throw new LiveAccessError()
      const occurrence = occurrenceId
        ? context.aggregate.occurrences.find(
            (item) => item.id === occurrenceId && item.sessionId === sessionId,
          )
        : context.occurrence
      if (!occurrence) throw new LiveNotFoundError()
      const recording = occurrence.recording
      if (recording.version !== expectedVersion) throw new LiveConflictError()
      if (
        published &&
        (!['review', 'ready'].includes(recording.state) ||
          !(recording.storageKey || recording.vimeo))
      )
        throw new LiveConflictError('A gravação ainda não está pronta para revisão e publicação.')
      recording.published = published
      if (published) recording.state = 'ready'
      if (published && segments && occurrence.id === target)
        recording.chapters = recordingChapters(occurrence.marks ?? [], segments)
      recording.version =
        Math.max(
          ...context.aggregate.occurrences
            .filter((item) => item.sessionId === sessionId)
            .map((item) => item.recording.version),
        ) + 1
      this.audit(
        context.aggregate,
        actor,
        published ? 'recording.published' : 'recording.withdrawn',
        occurrence.id,
      )
      return this.view(actor, context)
    })
  }

  /** Who sends a recording to Vimeo: the administration or a teacher assigned to the cohort. */
  private assertRecordingManager(actor: LiveActor, aggregate: LiveCohortAggregate) {
    if (
      !aggregate.cohort.courseId ||
      !isLiveTeam(actor) ||
      !(
        actor.admin === true ||
        liveEducatorCan(aggregate.cohort, actor.id, 'review_recording', this.clock().getTime())
      )
    )
      throw new LiveNotFoundError()
  }

  /** A recording that went through review (or publication): the only one that leaves for Vimeo. */
  private reviewedRecording(occurrence: LiveOccurrence) {
    const { recording } = occurrence
    if (!['review', 'ready'].includes(recording.state) || !recording.storageKey)
      throw new LiveConflictError('A gravação deste encontro ainda não foi revisada.')
    return recording
  }

  /** The reviewed MP4 for the Admin to sign a temporary URL with its own credentials. */
  async recordingSource(actor: LiveActor, occurrenceId: string): Promise<LiveRecordingSourceView> {
    const aggregate = await this.repository.findRoom({ occurrenceId })
    const occurrence = aggregate?.occurrences.find((item) => item.id === occurrenceId)
    if (!aggregate || !occurrence) throw new LiveNotFoundError()
    this.assertRecordingManager(actor, aggregate)
    const recording = this.reviewedRecording(occurrence)
    if (!this.options.recordingBucket)
      throw new LiveUnavailableError('O armazenamento das gravações ainda não está configurado.')
    const { cohort } = aggregate
    const session = aggregate.sessions.find((item) => item.id === occurrence.sessionId)
    // "<curso> · <aula> · <turma> · <data>": the name of the video on Vimeo.
    const title = [
      cohort.course?.title,
      session?.plan.title,
      cohort.title,
      new Intl.DateTimeFormat('pt-BR', { timeZone: cohort.timeZone, dateStyle: 'short' }).format(
        new Date(occurrence.startsAt),
      ),
    ]
      .filter((part): part is string => Boolean(part?.trim()))
      .join(' · ')
      .slice(0, 200)
    return { storageKey: recording.storageKey!, bucket: this.options.recordingBucket, title }
  }

  async recordingVimeo(actor: LiveActor, occurrenceId: string): Promise<LiveRecordingSummary> {
    const aggregate = await this.repository.findRoom({ occurrenceId })
    const occurrence = aggregate?.occurrences.find((item) => item.id === occurrenceId)
    if (!aggregate || !occurrence) throw new LiveNotFoundError()
    this.assertRecordingManager(actor, aggregate)
    return recordingSummary(occurrence)
  }

  /**
   * The Admin created (or follows) the video on Vimeo. Never changes the recording version: the
   * children's replay positions are kept. Audited.
   */
  async setRecordingVimeo(
    actor: LiveActor,
    occurrenceId: string,
    input: { videoId: string; embedUrl: string; status: string },
  ): Promise<LiveRecordingSummary> {
    const vimeo: LiveRecordingVimeo = liveVimeoRecording(input)
    return this.repository.roomTransaction({ occurrenceId }, (aggregate) => {
      const occurrence = aggregate.occurrences.find((item) => item.id === occurrenceId)
      if (!occurrence) throw new LiveNotFoundError()
      this.assertRecordingManager(actor, aggregate)
      const current = occurrence.recording.vimeo
      // A video being processed (or ready) is never swapped for another one: two publications
      // racing would leave the children on a video nobody follows. A failed one may be replaced.
      if (current && current.status !== 'failed' && current.videoId !== vimeo.videoId)
        throw new LiveConflictError('Esta gravação já tem um vídeo no Vimeo.')
      // The platform MP4 may be deleted once Vimeo is ready; a later status update still counts.
      if (!occurrence.recording.vimeo) this.reviewedRecording(occurrence)
      else if (!['review', 'ready'].includes(occurrence.recording.state))
        throw new LiveConflictError('A gravação deste encontro ainda não foi revisada.')
      occurrence.recording.vimeo = vimeo
      this.audit(aggregate, actor, `recording.vimeo-${vimeo.status}`, occurrence.id)
      return recordingSummary(occurrence)
    })
  }

  async replayPosition(actor: LiveActor, sessionId: string, version: number) {
    const context = await this.requireContext(actor, sessionId)
    this.assertReplayVersion(context, version)
    return {
      positionSeconds: await this.repository.readReplayPosition(sessionId, actor.id, version),
    }
  }

  private assertReplayVersion(context: LiveContext, version: number) {
    this.assertAvailable(context)
    if (
      context.role !== 'learner' ||
      !context.aggregate.occurrences.some(
        (item) =>
          item.sessionId === context.session.id &&
          item.recording.version === version &&
          item.recording.published &&
          item.recording.state === 'ready',
      )
    )
      throw new LiveNotFoundError()
  }

  async saveReplayPosition(
    actor: LiveActor,
    sessionId: string,
    version: number,
    positionSeconds: number,
  ) {
    if (!Number.isFinite(positionSeconds) || positionSeconds < 0 || positionSeconds > 14_400)
      throw new ValidationError('Posição da gravação inválida.')
    return this.mutateRoom(actor, sessionId, (context) => {
      this.assertReplayVersion(context, version)
      const position = Math.floor(positionSeconds)
      context.aggregate.replayPositions = [
        {
          sessionId,
          learnerId: actor.id,
          accountId: actor.accountId,
          version,
          positionSeconds: position,
        },
      ]
      return { positionSeconds: position }
    })
  }

  /**
   * A replacement is a new occurrence; it never rewrites the original recording/history.
   * Extending the commercial access is admin-only: a teacher schedules within the grant.
   */
  async replaceOccurrence(
    actor: LiveActor,
    sessionId: string,
    input: {
      expectedVersion: number
      startsAt: string
      endsAt: string
      extendAccessUntil?: string
    },
  ) {
    if (input.extendAccessUntil !== undefined && actor.admin !== true)
      throw new LiveAccessError('Somente a administração pode ampliar o prazo de acesso.')
    return this.mutateRoom(actor, sessionId, (context) => {
      if (context.role !== 'teacher') throw new LiveAccessError()
      if (
        context.occurrence.version !== input.expectedVersion ||
        !['ended', 'cancelled'].includes(context.occurrence.state)
      )
        throw new LiveConflictError(
          'Encerre ou cancele o encontro atual antes de marcar a reposição.',
        )
      const starts = validDate(input.startsAt),
        ends = validDate(input.endsAt)
      if (starts < this.clock().getTime() || ends <= starts || ends - starts > 4 * 3_600_000)
        throw new ValidationError('Confira as datas da reposição.')
      const relevant = context.aggregate.grants.filter(
        (grant) => grant.sessionId === sessionId && !grant.revokedAt,
      )
      if (input.extendAccessUntil) {
        const until = validDate(input.extendAccessUntil)
        if (until <= ends || until > this.clock().getTime() + 366 * 86_400_000)
          throw new ValidationError('Confira o novo prazo de acesso.')
        for (const grant of relevant)
          if (until > validDate(grant.endsAt)) grant.endsAt = new Date(until).toISOString()
        if (until > validDate(context.session.accessEndsAt))
          context.session.accessEndsAt = new Date(until).toISOString()
        this.audit(context.aggregate, actor, 'grant.extended', sessionId)
      }
      if (
        relevant.some(
          (grant) => starts < validDate(grant.startsAt) || ends >= validDate(grant.endsAt),
        ) ||
        ends >= validDate(context.session.accessEndsAt)
      )
        throw new LiveConflictError(
          'A reposição precisa caber no prazo de acesso. Peça à administração para ampliá-lo.',
        )
      const occurrence = this.newOccurrence(
        sessionId,
        new Date(starts).toISOString(),
        new Date(ends).toISOString(),
      )
      context.aggregate.occurrences.push(occurrence)
      context.session.occurrenceId = occurrence.id
      this.audit(context.aggregate, actor, 'occurrence.replacement', occurrence.id)
      return occurrence
    })
  }
}
