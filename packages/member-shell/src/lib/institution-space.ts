import {
  AREA_ATTENTION_KINDS,
  AREA_JOURNEY_LEVELS,
  ASSIGNMENT_PHASES,
  ASSIGNMENT_STATUSES,
  type AssignmentDetailView,
  type AssignmentLessonProgress,
  type AssignmentOptionsView,
  type AssignmentRecipientFacts,
  type AssignmentSummaryView,
  type AssignmentView,
  COURTESY_END_REASONS,
  COURTESY_INDICATED_VIA,
  COURTESY_STATUSES,
  INSTITUTION_PERSON_STATUSES,
  type InstitutionAttendedChildView,
  type InstitutionChildFileView,
  type InstitutionChildRowView,
  type InstitutionChildrenView,
  type InstitutionCourtesyItemView,
  type InstitutionCourtesyView,
  type InstitutionMuralView,
  type InstitutionOverviewView,
  type InstitutionPersonView,
  type InstitutionProfessionalOption,
  type InstitutionProfessionalRowView,
  type InstitutionProfessionalsView,
  type InstitutionSpaceSummaryView,
  isAssignmentKind,
  isInstitutionAreaKind,
  isInstitutionAreaRole,
  isInstitutionGrade,
  isInstitutionKind,
  isInstitutionStaffRole,
  isInstitutionStatus,
} from '@sistemazero/core/institutions'
import { LESSON_EVIDENCE_TIMELINE_KINDS } from '@sistemazero/core/lesson-sets'
import { isSkillId } from '@sistemazero/core/skills'

/**
 * As guardas das respostas da área das instituições (29/11/2026, Famílias e Escolas, lote 19;
 * contrato em `docs/familias-e-escolas/contratos/lote-19-area.md`, seções 5.3 e 14.4). Puro e sem
 * `zod`: as leituras do servidor e o BFF da comunidade adulta só confiam no que passa por aqui. As
 * vistas são as do core; a guarda confere a forma que as telas leem (ids, listas, números e o
 * vocabulário), não a regra de negócio (essa é do serviço).
 */

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type Rec = Record<string, unknown>

function record(value: unknown): Rec | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Rec)
    : null
}
const text = (value: unknown): value is string => typeof value === 'string'
const textOrNull = (value: unknown): value is string | null => value === null || text(value)
const bool = (value: unknown): value is boolean => typeof value === 'boolean'
const count = (value: unknown): value is number =>
  typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
const countOrNull = (value: unknown): value is number | null => value === null || count(value)
const numberOrNull = (value: unknown): value is number | null =>
  value === null || (typeof value === 'number' && Number.isFinite(value))
const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value)
function listOf<T>(value: unknown, item: (v: unknown) => v is T): value is T[] {
  return Array.isArray(value) && value.every(item)
}

export function isUuid(value: unknown): value is string {
  return typeof value === 'string' && UUID.test(value)
}

/** O código e a frase de um envelope `{error: {code, message}}` (o que não for texto fica de fora). */
export function areaUpstreamError(body: unknown): { code?: string; message?: string } {
  const error = record(record(body)?.error)
  const code = error?.code
  const message = error?.message
  return { code: text(code) ? code : undefined, message: text(message) ? message : undefined }
}

const uuidOrNull = (value: unknown): value is string | null => value === null || isUuid(value)

// ── A instituição e quem vê ─────────────────────────────────────────────────────────────────

export function isInstitutionSpaceSummaryView(
  value: unknown,
): value is InstitutionSpaceSummaryView {
  const v = record(value)
  if (v === null) return false
  const visit = v.visit === null ? null : record(v.visit)
  return (
    isUuid(v.id) &&
    text(v.name) &&
    v.name.trim() !== '' &&
    isInstitutionAreaKind(v.kind) &&
    isInstitutionStatus(v.status) &&
    (v.role === null || isInstitutionAreaRole(v.role)) &&
    (v.visit === null || (visit !== null && text(visit.at) && text(visit.until))) &&
    textOrNull(v.viewerName)
  )
}

/** `{spaces: [...]}` de `GET /institutions/space`; `null` fora da forma. */
export function spacesOf(body: unknown): InstitutionSpaceSummaryView[] | null {
  const list = record(body)?.spaces
  return listOf(list, isInstitutionSpaceSummaryView) ? list : null
}

// ── Profissionais ───────────────────────────────────────────────────────────────────────────

export function isInstitutionProfessionalRowView(
  value: unknown,
): value is InstitutionProfessionalRowView {
  const v = record(value)
  return (
    v !== null &&
    isUuid(v.invitationId) &&
    oneOf(['pending', 'expired', 'active'] as const, v.status) &&
    textOrNull(v.name) &&
    textOrNull(v.email) &&
    text(v.invitedAt) &&
    text(v.expiresAt) &&
    textOrNull(v.acceptedAt) &&
    count(v.children) &&
    count(v.plansActive)
  )
}

function isProfessionalOption(value: unknown): value is InstitutionProfessionalOption {
  const v = record(value)
  return v !== null && isUuid(v.ref) && text(v.shortName)
}

export function isInstitutionProfessionalsView(
  value: unknown,
): value is InstitutionProfessionalsView {
  const v = record(value)
  return (
    v !== null && listOf(v.professionals, isInstitutionProfessionalRowView) && bool(v.canInvite)
  )
}

/** A pessoa do convite (lote 11), como o convite pelo espaço devolve. */
export function isInstitutionPersonView(value: unknown): value is InstitutionPersonView {
  const v = record(value)
  return (
    v !== null &&
    isUuid(v.invitationId) &&
    text(v.email) &&
    isInstitutionStaffRole(v.role) &&
    oneOf(INSTITUTION_PERSON_STATUSES, v.status) &&
    uuidOrNull(v.userId) &&
    textOrNull(v.name) &&
    text(v.invitedAt) &&
    text(v.expiresAt) &&
    textOrNull(v.acceptedAt) &&
    textOrNull(v.endedAt)
  )
}

// ── Crianças ────────────────────────────────────────────────────────────────────────────────

export function isInstitutionChildRowView(value: unknown): value is InstitutionChildRowView {
  const v = record(value)
  if (v === null) return false
  const professional = v.professional === null ? null : record(v.professional)
  return (
    isUuid(v.enrollmentId) &&
    isUuid(v.profileId) &&
    text(v.name) &&
    countOrNull(v.age) &&
    text(v.confirmedAt) &&
    (v.professional === null ||
      (professional !== null &&
        uuidOrNull(professional.ref) &&
        text(professional.shortName) &&
        bool(professional.active))) &&
    (v.planPhase === null || oneOf(ASSIGNMENT_PHASES, v.planPhase))
  )
}

function isAttendedPlan(value: unknown): boolean {
  if (value === null) return true
  const p = record(value)
  return (
    p !== null &&
    isUuid(p.id) &&
    oneOf(['rascunho', 'ativa'] as const, p.status) &&
    textOrNull(p.objective) &&
    countOrNull(p.weeklyLessons) &&
    text(p.createdAt) &&
    textOrNull(p.passedAt) &&
    textOrNull(p.reviewOn) &&
    bool(p.reviewDue) &&
    countOrNull(p.lessonsTotal) &&
    countOrNull(p.lessonsDone) &&
    countOrNull(p.lessonsThisWeek)
  )
}

export function isInstitutionAttendedChildView(
  value: unknown,
): value is InstitutionAttendedChildView {
  const v = record(value)
  return (
    v !== null &&
    isUuid(v.profileId) &&
    text(v.name) &&
    countOrNull(v.age) &&
    text(v.confirmedAt) &&
    isAttendedPlan(v.plan)
  )
}

/** As duas formas: a da coordenação (e da visita) e a do profissional. */
export function isInstitutionChildrenView(value: unknown): value is InstitutionChildrenView {
  const v = record(value)
  if (v === null || !bool(v.truncated)) return false
  if (v.role === 'coordenacao')
    return (
      bool(v.visit) &&
      listOf(v.children, isInstitutionChildRowView) &&
      listOf(v.professionals, isProfessionalOption)
    )
  if (v.role === 'profissional')
    return listOf(v.children, isInstitutionAttendedChildView) && bool(v.progressUnavailable)
  return false
}

// ── O Início da coordenação ─────────────────────────────────────────────────────────────────

export function isInstitutionOverviewView(value: unknown): value is InstitutionOverviewView {
  const v = record(value)
  if (v === null) return false
  const institution = record(v.institution)
  const counts = record(v.counts)
  const paying = v.payingFamilies === null ? null : record(v.payingFamilies)
  return (
    institution !== null &&
    isUuid(institution.id) &&
    text(institution.name) &&
    isInstitutionAreaKind(institution.kind) &&
    isInstitutionStatus(institution.status) &&
    text(institution.since) &&
    counts !== null &&
    count(counts.children) &&
    count(counts.plansActive) &&
    count(counts.waitingPlan) &&
    count(counts.professionals) &&
    listOf(v.professionals, isInstitutionProfessionalRowView) &&
    listOf(v.children, isInstitutionChildRowView) &&
    listOf(v.attention, (item: unknown): item is { kind: never; count: number } => {
      const a = record(item)
      return a !== null && oneOf(AREA_ATTENTION_KINDS, a.kind) && count(a.count)
    }) &&
    textOrNull(v.code) &&
    (v.payingFamilies === null ||
      (paying !== null && count(paying.count) && textOrNull(paying.countedOn)))
  )
}

// ── O plano (lote 18) ───────────────────────────────────────────────────────────────────────

function isLessonRef(
  value: unknown,
): value is { id: string; number: number | null; title: string } {
  const v = record(value)
  return v !== null && text(v.id) && countOrNull(v.number) && text(v.title)
}

function isIdTitle(value: unknown): value is { id: string; title: string } {
  const v = record(value)
  return v !== null && text(v.id) && text(v.title)
}

/** A vista do plano ou da tarefa do lote 18 (o `AssignmentView` do core). */
export function isAssignmentView(value: unknown): value is AssignmentView {
  const v = record(value)
  if (v === null) return false
  const createdBy = record(v.createdBy)
  return (
    isUuid(v.id) &&
    isAssignmentKind(v.kind) &&
    oneOf(ASSIGNMENT_STATUSES, v.status) &&
    oneOf(ASSIGNMENT_PHASES, v.phase) &&
    isIdTitle(v.lessonSet) &&
    isIdTitle(v.course) &&
    listOf(v.lessons, isLessonRef) &&
    textOrNull(v.startsAt) &&
    textOrNull(v.dueAt) &&
    bool(v.acceptLate) &&
    bool(v.grading) &&
    textOrNull(v.objective) &&
    countOrNull(v.weeklyLessons) &&
    textOrNull(v.reviewOn) &&
    bool(v.reviewDue) &&
    listOf(v.focusSkills, isSkillId) &&
    createdBy !== null &&
    textOrNull(createdBy.name) &&
    isInstitutionStaffRole(createdBy.role) &&
    text(v.createdAt) &&
    textOrNull(v.passedAt) &&
    textOrNull(v.endedAt) &&
    textOrNull(v.resultsRecordedAt) &&
    textOrNull(v.closedAt) &&
    count(v.recipientsCount)
  )
}

const FACT_COUNTS = [
  'lessonsTotal',
  'lessonsDone',
  'objectivesTotal',
  'objectivesPassed',
  'quizzesTotal',
  'quizzesPassed',
  'verifications',
  'lessonsThisWeek',
] as const

function isRecipientFacts(value: unknown): value is AssignmentRecipientFacts {
  const v = record(value)
  return (
    v !== null &&
    FACT_COUNTS.every((key) => count(v[key])) &&
    textOrNull(v.lessonsDoneAt) &&
    textOrNull(v.objectivesMetAt) &&
    numberOrNull(v.quizBestScore) &&
    bool(v.didLessons) &&
    (v.metObjectives === null || bool(v.metObjectives)) &&
    (v.onTime === null || bool(v.onTime)) &&
    bool(v.doneBeforeStart) &&
    textOrNull(v.currentLessonId) &&
    bool(v.opened)
  )
}

function isLessonProgress(value: unknown): value is AssignmentLessonProgress {
  const v = record(value)
  if (v === null) return false
  const quiz = record(v.quiz)
  return (
    isLessonRef(v.lesson) &&
    bool(v.available) &&
    textOrNull(v.completedAt) &&
    count(v.verifications) &&
    textOrNull(v.lastVerificationAt) &&
    Array.isArray(v.objectives) &&
    v.objectives.every((o) => record(o) !== null) &&
    quiz !== null &&
    count(quiz.total) &&
    count(quiz.passed) &&
    textOrNull(quiz.passedAt)
  )
}

/** Os conjuntos usáveis e as crianças (`GET …/assignments/options`). */
export function isAssignmentOptionsView(value: unknown): value is AssignmentOptionsView {
  const v = record(value)
  return (
    v !== null &&
    isAssignmentKind(v.kind) &&
    listOf(v.lessonSets, (set: unknown): set is never => {
      const s = record(set)
      const course = s === null ? null : record(s.course)
      return (
        s !== null &&
        isUuid(s.id) &&
        text(s.title) &&
        textOrNull(s.description) &&
        countOrNull(s.meetings) &&
        course !== null &&
        text(course.id) &&
        text(course.title) &&
        text(course.slug) &&
        listOf(s.lessons, isLessonRef) &&
        listOf(s.skills, isSkillId)
      )
    }) &&
    listOf(v.children, (child: unknown): child is never => {
      const c = record(child)
      return (
        c !== null &&
        isUuid(c.profileId) &&
        text(c.name) &&
        (c.grade === null || isInstitutionGrade(c.grade)) &&
        uuidOrNull(c.openPlanId)
      )
    }) &&
    bool(v.gradingAllowed)
  )
}

function isSummaryRecipient(value: unknown): boolean {
  const v = record(value)
  return v !== null && isUuid(v.profileId) && text(v.childName) && bool(v.active)
}

export function isAssignmentSummaryView(value: unknown): value is AssignmentSummaryView {
  const v = record(value)
  return (
    v !== null &&
    isAssignmentView(v) &&
    bool(v.restricted) &&
    Array.isArray(v.recipients) &&
    v.recipients.every(isSummaryRecipient) &&
    countOrNull(v.done)
  )
}

/** `{items: [...]}` de `GET …/assignments?state=`; `null` fora da forma. */
export function assignmentItemsOf(body: unknown): { items: AssignmentSummaryView[] } | null {
  const items = record(body)?.items
  return listOf(items, isAssignmentSummaryView) ? { items } : null
}

export function isAssignmentDetailView(value: unknown): value is AssignmentDetailView {
  const v = record(value)
  return (
    v !== null &&
    isAssignmentView(v) &&
    Array.isArray(v.recipients) &&
    v.recipients.every((r) => {
      const recipient = record(r)
      return (
        recipient !== null &&
        isUuid(recipient.profileId) &&
        text(recipient.childName) &&
        bool(recipient.active) &&
        (recipient.facts === null || isRecipientFacts(recipient.facts))
      )
    }) &&
    bool(v.progressUnavailable) &&
    listOf(v.lessonsOffline, text)
  )
}

// ── A ficha da criança ──────────────────────────────────────────────────────────────────────

export function isInstitutionChildFileView(value: unknown): value is InstitutionChildFileView {
  const v = record(value)
  if (v === null) return false
  const institution = record(v.institution)
  const child = record(v.child)
  const plan = v.plan === null ? null : record(v.plan)
  const week = v.week === null ? null : record(v.week)
  const skills = v.skills === null ? null : record(v.skills)
  return (
    institution !== null &&
    isUuid(institution.id) &&
    text(institution.name) &&
    isInstitutionAreaKind(institution.kind) &&
    child !== null &&
    isUuid(child.profileId) &&
    isUuid(child.enrollmentId) &&
    text(child.name) &&
    countOrNull(child.age) &&
    (child.level === null || oneOf(AREA_JOURNEY_LEVELS, child.level)) &&
    text(child.authorizedAt) &&
    text(child.confirmedAt) &&
    (v.plan === null ||
      (plan !== null &&
        isAssignmentView(plan.assignment) &&
        (plan.facts === null || isRecipientFacts(plan.facts)) &&
        listOf(plan.lessons, isLessonProgress))) &&
    (v.week === null ||
      (week !== null &&
        text(week.since) &&
        bool(week.truncated) &&
        listOf(week.events, (event: unknown): event is never => {
          const e = record(event)
          return (
            e !== null &&
            text(e.at) &&
            text(e.lessonId) &&
            oneOf(LESSON_EVIDENCE_TIMELINE_KINDS, e.kind) &&
            bool(e.passed)
          )
        }))) &&
    (v.skills === null ||
      (skills !== null &&
        text(skills.month) &&
        listOf(skills.counts, (item: unknown): item is never => {
          const s = record(item)
          return s !== null && isSkillId(s.skill) && count(s.times)
        }))) &&
    bool(v.progressUnavailable)
  )
}

// ── A cortesia (lote 16) e o mural (lote 17) ────────────────────────────────────────────────

export function isInstitutionCourtesyItemView(
  value: unknown,
): value is InstitutionCourtesyItemView {
  const v = record(value)
  return (
    v !== null &&
    isUuid(v.id) &&
    oneOf(COURTESY_STATUSES, v.status) &&
    text(v.childName) &&
    text(v.email) &&
    oneOf(COURTESY_INDICATED_VIA, v.indicatedVia) &&
    text(v.indicatedAt) &&
    textOrNull(v.acceptedAt) &&
    textOrNull(v.lastDay) &&
    bool(v.renews) &&
    bool(v.renewalStopped) &&
    textOrNull(v.endedAt) &&
    (v.endedReason === null || oneOf(COURTESY_END_REASONS, v.endedReason)) &&
    // `rank` é acréscimo do lote 16: o serviço antigo pode não mandar.
    (v.rank === undefined || countOrNull(v.rank))
  )
}

export function isInstitutionCourtesyView(value: unknown): value is InstitutionCourtesyView {
  const v = record(value)
  if (v === null) return false
  const institution = record(v.institution)
  return (
    institution !== null &&
    isUuid(institution.id) &&
    text(institution.name) &&
    isInstitutionKind(institution.kind) &&
    count(v.payingFamilies) &&
    textOrNull(v.countedOn) &&
    count(v.slots) &&
    count(v.open) &&
    bool(v.canIndicate) &&
    (v.indicateBlocked === null ||
      oneOf(['sem-vaga', 'instituicao-indisponivel', 'sem-codigo'] as const, v.indicateBlocked)) &&
    listOf(v.courtesies, isInstitutionCourtesyItemView)
  )
}

export function isInstitutionMuralView(value: unknown): value is InstitutionMuralView {
  const v = record(value)
  return (
    v !== null &&
    isInstitutionKind(v.kind) &&
    bool(v.toggleable) &&
    bool(v.on) &&
    countOrNull(v.consents) &&
    textOrNull(v.syncedAt) &&
    bool(v.pendingSync)
  )
}
