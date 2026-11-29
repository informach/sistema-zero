import {
  type AssignableChildView,
  type AssignmentListState,
  type AssignmentPhase,
  assignmentPhase,
  type InstitutionAssignmentsAdminView,
  type InstitutionContractMode,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionStatus,
} from '@sistemazero/core/institutions'
import type {
  LessonEvidenceObjective,
  LessonEvidenceResponse,
  LessonSetOption,
} from '@sistemazero/core/lesson-sets'
import { InstitutionAssignmentService } from '../../src/application/institution-assignment.service'
import {
  type ActiveChanges,
  type AssignmentAggregate,
  type AssignmentInstitution,
  type AssignmentRecipientRecord,
  type AssignmentRecord,
  type AssignmentResultRecord,
  type AssignmentScopeFilter,
  type AssignmentSnapshot,
  type AssignmentSystemRepository,
  type AssignmentTenantRepository,
  type ChildReach,
  type CreateAssignmentOutcome,
  type DraftChanges,
  emptyPhaseCounts,
  type NewAssignment,
  type PassOutcome,
  type UpdateDraftOutcome,
} from '../../src/domain/assignment'
import type { GatewayResult, LessonEvidenceCall } from '../../src/domain/invitation'
import { CheckViolation, FakeInstitutionsGateway, silentLogger } from './in-memory'

// Falsos do lote 18 (seção 15.3 do contrato): o banco da tarefa em memória com os CHECKs, os
// únicos parciais e as FKs compostas que importam; as duas portas (o espaço filtra pela
// instituição, como a política de linha); o relógio falso; e o members de mentira (os conjuntos e
// as evidências com o corte `until`).

/** Uma inscrição como a tarefa a lê (a confirmada é a criança que a instituição atende). */
export interface FakeEnrollment {
  id: string
  institutionId: string
  profileId: string
  childName: string
  grade: InstitutionGrade | null
  status: 'confirmada' | 'encerrada' | 'cancelada' | 'aguardando_pagamento'
  professionalUserId: string | null
  confirmedAt: number
  endedAt: number | null
  createdAt: number
}

type StoredRecipient = {
  assignmentId: string
  institutionId: string
  profileId: string
  enrollmentId: string
}
type StoredResult = AssignmentResultRecord & { assignmentId: string; institutionId: string }

/** Uma regra de único do banco segurou (o espaço relê ou responde 409). */
export class UniqueViolation extends Error {
  constructor(readonly constraint: string) {
    super(`UNIQUE ${constraint}`)
  }
}

/** O relógio falso (todos os falsos e o serviço leem o mesmo). */
export class FakeClock {
  constructor(public ms: number) {}
  now = (): Date => new Date(this.ms)
  set(iso: string): void {
    this.ms = Date.parse(iso)
  }
  advance(ms: number): void {
    this.ms += ms
  }
}

const iso = (ms: number | null): string | null => (ms === null ? null : new Date(ms).toISOString())
const COLLATOR = new Intl.Collator('pt-BR', { sensitivity: 'base' })

/** O banco da tarefa em memória (o que o Postgres recusaria, aqui lança). */
export class InMemoryAssignmentDb {
  readonly institutions = new Map<string, AssignmentInstitution>()
  readonly enrollments: FakeEnrollment[] = []
  readonly assignments: AssignmentRecord[] = []
  readonly recipients: StoredRecipient[] = []
  readonly results: StoredResult[] = []
  private seq = 0

  constructor(readonly clock: FakeClock) {}

  id(prefix = 'dddddddd'): string {
    this.seq += 1
    return `${prefix}-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
  }

  addInstitution(input: {
    kind: InstitutionKind
    name?: string
    status?: InstitutionStatus
    contractModes?: InstitutionContractMode[]
  }): string {
    const id = this.id('eeeeeeee')
    this.institutions.set(id, {
      id,
      name: input.name ?? 'Instituição',
      kind: input.kind,
      status: input.status ?? 'em_uso',
      contractModes: input.contractModes ?? ['codigo'],
    })
    return id
  }

  /** Uma criança com a inscrição confirmada (o perfil novo, ou o dado). */
  enroll(
    institutionId: string,
    input: {
      childName: string
      profileId?: string
      grade?: InstitutionGrade | null
      professionalUserId?: string | null
      confirmedAt?: number
    },
  ): FakeEnrollment {
    const enrollment: FakeEnrollment = {
      id: this.id('ffffffff'),
      institutionId,
      profileId: input.profileId ?? this.id('cccccccc'),
      childName: input.childName,
      grade: input.grade ?? null,
      status: 'confirmada',
      professionalUserId: input.professionalUserId ?? null,
      confirmedAt: input.confirmedAt ?? this.clock.ms - 86_400_000,
      endedAt: null,
      createdAt: input.confirmedAt ?? this.clock.ms - 86_400_000,
    }
    this.enrollments.push(enrollment)
    return enrollment
  }

  /** Uma inscrição que a instituição não vê (pendente ou cancelada), com outro nome. */
  unseen(
    institutionId: string,
    profileId: string,
    childName: string,
    status: 'cancelada' | 'aguardando_pagamento',
  ): FakeEnrollment {
    const enrollment: FakeEnrollment = {
      id: this.id('ffffffff'),
      institutionId,
      profileId,
      childName,
      grade: 'ef9',
      status,
      professionalUserId: null,
      confirmedAt: this.clock.ms,
      endedAt: status === 'cancelada' ? this.clock.ms : null,
      createdAt: this.clock.ms,
    }
    this.enrollments.push(enrollment)
    return enrollment
  }

  /**
   * A inscrição que a vista usa para o perfil na instituição: a confirmada primeiro, senão a
   * encerrada mais nova (a pendente e a cancelada nunca aparecem).
   */
  enrollmentOf(institutionId: string, profileId: string): FakeEnrollment | undefined {
    return this.enrollments
      .filter(
        (x) =>
          x.institutionId === institutionId &&
          x.profileId === profileId &&
          (x.status === 'confirmada' || x.status === 'encerrada'),
      )
      .sort(
        (x, y) =>
          Number(y.status === 'confirmada') - Number(x.status === 'confirmada') ||
          y.createdAt - x.createdAt,
      )[0]
  }

  /** A família encerrou a inscrição (a criança saiu da instituição). */
  leave(enrollmentId: string, at = this.clock.ms): void {
    const found = this.enrollments.find((e) => e.id === enrollmentId)
    if (!found) throw new Error('inscrição')
    found.status = 'encerrada'
    found.endedAt = at
  }

  /** Os CHECKs de `assignments` (seção 7.2). */
  check(a: AssignmentRecord): void {
    const rules: [string, boolean][] = [
      ['plan_profile', (a.kind === 'plano') === (a.planProfileId !== null)],
      ['plan', a.kind !== 'plano' || (a.dueAt === null && !a.grading && !a.acceptLate)],
      [
        'task',
        a.kind !== 'tarefa' ||
          (a.objective === null &&
            a.weeklyLessons === null &&
            a.reviewOn === null &&
            a.focusSkills.length === 0),
      ],
      ['lesson_ids', a.lessonIds.length >= 1 && a.lessonIds.length <= 12],
      [
        'due',
        a.dueAt === null || a.startsAt === null || Date.parse(a.dueAt) > Date.parse(a.startsAt),
      ],
      ['draft', a.status !== 'rascunho' || a.passedAt === null],
      ['active', a.status !== 'ativa' || (a.passedAt !== null && a.startsAt !== null)],
      ['draft_profiles', a.draftProfileIds.length === 0 || a.status === 'rascunho'],
      ['ended_at', (a.status === 'encerrada') === (a.endedAt !== null)],
      ['ended_reason', (a.status === 'encerrada') === (a.endedReason !== null)],
      ['closed', a.closedAt === null || a.resultsRecordedAt !== null],
    ]
    for (const [rule, ok] of rules) if (!ok) throw new CheckViolation(`assignments_${rule}_check`)
  }

  /** Os únicos parciais: o `requestId` e o plano aberto por criança. */
  uniques(a: AssignmentRecord): void {
    for (const other of this.assignments) {
      if (other.id === a.id || other.institutionId !== a.institutionId) continue
      if (a.requestId && other.requestId === a.requestId)
        throw new UniqueViolation('assignments_request_uq')
      const open = (x: AssignmentRecord) =>
        x.kind === 'plano' && (x.status === 'rascunho' || x.status === 'ativa')
      if (open(a) && open(other) && other.planProfileId === a.planProfileId)
        throw new UniqueViolation('assignments_open_plan_uq')
    }
  }

  save(a: AssignmentRecord): AssignmentRecord {
    this.check(a)
    this.uniques(a)
    const index = this.assignments.findIndex((x) => x.id === a.id)
    if (index >= 0) this.assignments[index] = a
    else this.assignments.push(a)
    return { ...a }
  }

  /** As FKs compostas do destinatário (a tarefa e a inscrição da MESMA instituição). */
  addRecipient(row: StoredRecipient): void {
    const assignment = this.assignments.find((a) => a.id === row.assignmentId)
    const enrollment = this.enrollments.find((e) => e.id === row.enrollmentId)
    if (assignment?.institutionId !== row.institutionId) throw new Error('FK 23503 tarefa')
    if (enrollment?.institutionId !== row.institutionId) throw new Error('FK 23503 inscrição')
    if (
      this.recipients.some(
        (r) => r.assignmentId === row.assignmentId && r.profileId === row.profileId,
      )
    )
      throw new UniqueViolation('assignment_recipients_pk')
    this.recipients.push(row)
  }

  confirmed(institutionId: string, profileIds: readonly string[], reach: ChildReach) {
    const out = new Map<string, string>()
    for (const e of this.enrollments) {
      if (e.institutionId !== institutionId || e.status !== 'confirmada') continue
      if (!profileIds.includes(e.profileId)) continue
      if (reach.professionalUserId && e.professionalUserId !== reach.professionalUserId) continue
      out.set(e.profileId, e.id)
    }
    return out
  }

  aggregate(a: AssignmentRecord): AssignmentAggregate {
    const recipientOf = (profileId: string): AssignmentRecipientRecord[] => {
      const e = this.enrollmentOf(a.institutionId, profileId)
      if (!e) return []
      return [
        {
          profileId,
          enrollmentId: e.id,
          childName: e.childName,
          grade: e.grade,
          active: e.status === 'confirmada',
          professionalUserId: e.professionalUserId,
        },
      ]
    }
    const recipients =
      a.status === 'rascunho'
        ? a.draftProfileIds.flatMap(recipientOf)
        : this.recipients
            .filter((r) => r.assignmentId === a.id)
            .flatMap((r) => recipientOf(r.profileId))
            .sort((x, y) => COLLATOR.compare(x.childName, y.childName))
    return {
      assignment: { ...a },
      recipients,
      results: this.results
        .filter((r) => r.assignmentId === a.id)
        .map(({ assignmentId: _a, institutionId: _i, ...r }) => ({ ...r })),
    }
  }
}

function snapshotFields(snapshot: AssignmentSnapshot) {
  return {
    lessonSetId: snapshot.lessonSetId,
    lessonSetTitle: snapshot.lessonSetTitle,
    courseId: snapshot.courseId,
    courseTitle: snapshot.courseTitle,
    lessons: snapshot.lessons.map((l) => ({ ...l })),
    lessonIds: snapshot.lessons.map((l) => l.id),
  }
}

/** O espaço de UMA instituição (a política de linha: só as linhas dela aparecem). */
export class InMemoryAssignmentTenant implements AssignmentTenantRepository {
  constructor(
    private readonly db: InMemoryAssignmentDb,
    readonly institutionId: string,
  ) {}

  private own(): AssignmentRecord[] {
    return this.db.assignments.filter((a) => a.institutionId === this.institutionId)
  }

  async institution(): Promise<AssignmentInstitution | null> {
    const found = this.db.institutions.get(this.institutionId)
    return found ? { ...found, contractModes: [...found.contractModes] } : null
  }

  async findByRequestId(requestId: string): Promise<AssignmentRecord | null> {
    const found = this.own().find((a) => a.requestId === requestId)
    return found ? { ...found } : null
  }

  async find(assignmentId: string): Promise<AssignmentAggregate | null> {
    const found = this.own().find((a) => a.id === assignmentId)
    return found ? this.db.aggregate(found) : null
  }

  async reaches(assignment: AssignmentRecord, filter: AssignmentScopeFilter): Promise<boolean> {
    if (filter.scope === 'todas') return true
    if (filter.scope === 'proprias') return assignment.createdBy === filter.userId
    return (
      assignment.kind === 'plano' &&
      this.db.enrollments.some(
        (e) =>
          e.institutionId === this.institutionId &&
          e.profileId === assignment.planProfileId &&
          e.status === 'confirmada' &&
          e.professionalUserId === filter.userId,
      )
    )
  }

  async list(
    filter: AssignmentScopeFilter,
    state: AssignmentListState,
    limit: number,
  ): Promise<AssignmentAggregate[]> {
    const inState = (a: AssignmentRecord) =>
      state === 'encerradas'
        ? a.status === 'encerrada' && a.endedReason === 'encerrada'
        : a.status !== 'encerrada'
    const out: AssignmentAggregate[] = []
    const rows = this.own()
      .filter(inState)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
    for (const a of rows) if (await this.reaches(a, filter)) out.push(this.db.aggregate(a))
    return out.slice(0, limit)
  }

  async assignableChildren(reach: ChildReach, limit: number): Promise<AssignableChildView[]> {
    return this.db.enrollments
      .filter(
        (e) =>
          e.institutionId === this.institutionId &&
          e.status === 'confirmada' &&
          (!reach.professionalUserId || e.professionalUserId === reach.professionalUserId),
      )
      .sort((a, b) => COLLATOR.compare(a.childName, b.childName))
      .slice(0, limit)
      .map((e) => ({
        profileId: e.profileId,
        name: e.childName,
        grade: e.grade,
        openPlanId:
          this.own().find(
            (a) =>
              a.kind === 'plano' &&
              a.planProfileId === e.profileId &&
              (a.status === 'rascunho' || a.status === 'ativa'),
          )?.id ?? null,
      }))
  }

  async create(input: NewAssignment, reach: ChildReach): Promise<CreateAssignmentOutcome> {
    if (input.requestId) {
      const existing = this.own().find((a) => a.requestId === input.requestId)
      if (existing) return { outcome: 'request-exists', assignment: { ...existing } }
    }
    const byProfile = this.db.confirmed(this.institutionId, input.profileIds, reach)
    if (input.profileIds.some((p) => !byProfile.has(p))) return { outcome: 'child-out-of-reach' }
    const nowIso = input.now.toISOString()
    const record: AssignmentRecord = {
      id: this.db.id('aaaaaaaa'),
      institutionId: this.institutionId,
      kind: input.kind,
      status: input.pass ? 'ativa' : 'rascunho',
      endedReason: null,
      requestId: input.requestId,
      createdBy: input.createdBy,
      createdByName: input.createdByName,
      createdByRole: input.createdByRole,
      ...snapshotFields(input.snapshot),
      draftProfileIds: input.pass ? [] : [...input.profileIds],
      planProfileId: input.kind === 'plano' ? (input.profileIds[0] ?? null) : null,
      startsAt: input.startsAt?.toISOString() ?? null,
      dueAt: input.dueAt?.toISOString() ?? null,
      passedAt: input.pass ? nowIso : null,
      acceptLate: input.acceptLate,
      grading: input.grading,
      objective: input.objective,
      weeklyLessons: input.weeklyLessons,
      reviewOn: input.reviewOn,
      focusSkills: [...input.focusSkills],
      endedAt: null,
      endedBy: null,
      resultsRecordedAt: null,
      closedAt: null,
      resultAttempts: 0,
      resultNextAttemptAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    }
    try {
      this.db.save(record)
    } catch (error) {
      if (error instanceof UniqueViolation && error.constraint === 'assignments_open_plan_uq')
        return { outcome: 'plan-open' }
      throw error
    }
    if (input.pass)
      for (const profileId of input.profileIds)
        this.db.addRecipient({
          assignmentId: record.id,
          institutionId: this.institutionId,
          profileId,
          enrollmentId: byProfile.get(profileId) ?? '',
        })
    return { outcome: 'created', assignment: { ...record } }
  }

  async updateDraft(
    assignmentId: string,
    changes: DraftChanges,
    reach: ChildReach,
  ): Promise<UpdateDraftOutcome> {
    const found = this.own().find((a) => a.id === assignmentId)
    if (found?.status !== 'rascunho') return { outcome: 'not-draft' }
    const next: AssignmentRecord = { ...found, updatedAt: this.db.clock.now().toISOString() }
    if (changes.profileIds !== undefined) {
      const byProfile = this.db.confirmed(this.institutionId, changes.profileIds, reach)
      if (changes.profileIds.some((p) => !byProfile.has(p)))
        return { outcome: 'child-out-of-reach' }
      next.draftProfileIds = [...changes.profileIds]
      if (next.kind === 'plano') next.planProfileId = changes.profileIds[0] ?? next.planProfileId
    }
    if (changes.snapshot) Object.assign(next, snapshotFields(changes.snapshot))
    if (changes.startsAt !== undefined) next.startsAt = changes.startsAt?.toISOString() ?? null
    if (changes.dueAt !== undefined) next.dueAt = changes.dueAt?.toISOString() ?? null
    if (changes.acceptLate !== undefined) next.acceptLate = changes.acceptLate
    if (changes.grading !== undefined) next.grading = changes.grading
    if (changes.objective !== undefined) next.objective = changes.objective
    if (changes.weeklyLessons !== undefined) next.weeklyLessons = changes.weeklyLessons
    if (changes.reviewOn !== undefined) next.reviewOn = changes.reviewOn
    if (changes.focusSkills !== undefined) next.focusSkills = [...changes.focusSkills]
    try {
      return { outcome: 'updated', assignment: this.db.save(next) }
    } catch (error) {
      if (error instanceof UniqueViolation && error.constraint === 'assignments_open_plan_uq')
        return { outcome: 'plan-open' }
      throw error
    }
  }

  async updateActive(
    assignmentId: string,
    changes: ActiveChanges,
  ): Promise<AssignmentRecord | null> {
    const found = this.own().find((a) => a.id === assignmentId)
    if (found?.status !== 'ativa') return null
    if (changes.dueAt !== undefined && found.resultsRecordedAt !== null) return null
    const next: AssignmentRecord = { ...found, updatedAt: this.db.clock.now().toISOString() }
    if (changes.dueAt !== undefined) next.dueAt = changes.dueAt.toISOString()
    if (changes.acceptLate !== undefined) next.acceptLate = changes.acceptLate
    if (changes.objective !== undefined) next.objective = changes.objective
    if (changes.weeklyLessons !== undefined) next.weeklyLessons = changes.weeklyLessons
    if (changes.reviewOn !== undefined) next.reviewOn = changes.reviewOn
    if (changes.focusSkills !== undefined) next.focusSkills = [...changes.focusSkills]
    return this.db.save(next)
  }

  async pass(
    assignmentId: string,
    input: { snapshot: AssignmentSnapshot; startsAt: Date; now: Date },
    reach: ChildReach,
  ): Promise<PassOutcome> {
    const found = this.own().find((a) => a.id === assignmentId)
    if (found?.status !== 'rascunho') return { outcome: 'not-draft' }
    const profileIds = [...found.draftProfileIds]
    const byProfile = this.db.confirmed(this.institutionId, profileIds, reach)
    if (profileIds.length === 0 || profileIds.some((p) => !byProfile.has(p)))
      return { outcome: 'child-out-of-reach' }
    const saved = this.db.save({
      ...found,
      ...snapshotFields(input.snapshot),
      status: 'ativa',
      passedAt: input.now.toISOString(),
      startsAt: input.startsAt.toISOString(),
      draftProfileIds: [],
      updatedAt: input.now.toISOString(),
    })
    for (const profileId of profileIds)
      this.db.addRecipient({
        assignmentId,
        institutionId: this.institutionId,
        profileId,
        enrollmentId: byProfile.get(profileId) ?? '',
      })
    return { outcome: 'passed', assignment: saved }
  }

  async end(assignmentId: string, actorId: string, at: Date): Promise<AssignmentRecord | null> {
    const found = this.own().find((a) => a.id === assignmentId)
    if (!found || found.status === 'encerrada') return null
    const draft = found.status === 'rascunho'
    return this.db.save({
      ...found,
      status: 'encerrada',
      endedReason: draft ? 'descartada' : 'encerrada',
      endedAt: at.toISOString(),
      endedBy: actorId,
      draftProfileIds: [],
      closedAt:
        !draft && found.resultsRecordedAt ? (found.closedAt ?? at.toISOString()) : found.closedAt,
      updatedAt: at.toISOString(),
    })
  }
}

/** A espera depois de uma falha venceu (ou nunca houve falha). */
function retryDue(a: AssignmentRecord, now: Date): boolean {
  return a.resultNextAttemptAt === null || Date.parse(a.resultNextAttemptAt) <= now.getTime()
}

/** O sistema (o papel da equipe): o ciclo, a gravação do resultado e o Admin. */
export class InMemoryAssignmentSystem implements AssignmentSystemRepository {
  /** Quantas vezes cada passo rodou (o ciclo com a trava ocupada não roda nenhum). */
  readonly calls: string[] = []

  constructor(private readonly db: InMemoryAssignmentDb) {}

  private find(id: string): AssignmentRecord | undefined {
    return this.db.assignments.find((a) => a.id === id)
  }

  async findById(assignmentId: string): Promise<AssignmentRecord | null> {
    const found = this.find(assignmentId)
    return found ? { ...found } : null
  }

  async pendingDue(now: Date, limit: number): Promise<AssignmentRecord[]> {
    this.calls.push('pendingDue')
    return this.db.assignments
      .filter(
        (a) =>
          a.status === 'ativa' &&
          a.resultsRecordedAt === null &&
          a.dueAt !== null &&
          Date.parse(a.dueAt) <= now.getTime() &&
          retryDue(a, now),
      )
      .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''))
      .slice(0, limit)
      .map((a) => ({ ...a }))
  }

  async pendingEnded(now: Date, limit: number): Promise<AssignmentRecord[]> {
    this.calls.push('pendingEnded')
    return this.db.assignments
      .filter(
        (a) =>
          a.status === 'encerrada' &&
          a.endedReason === 'encerrada' &&
          a.resultsRecordedAt === null &&
          retryDue(a, now),
      )
      .slice(0, limit)
      .map((a) => ({ ...a }))
  }

  async lateOpen(limit: number): Promise<AssignmentRecord[]> {
    this.calls.push('lateOpen')
    return this.db.assignments
      .filter((a) => a.resultsRecordedAt !== null && a.closedAt === null)
      .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
      .slice(0, limit)
      .map((a) => ({ ...a }))
  }

  async recipientsAt(assignmentId: string, cutoff: Date): Promise<string[]> {
    const at = cutoff.getTime()
    return this.db.recipients
      .filter((r) => r.assignmentId === assignmentId)
      .filter((r) =>
        this.db.enrollments.some(
          (e) =>
            e.institutionId === r.institutionId &&
            e.profileId === r.profileId &&
            (e.status === 'confirmada' || e.status === 'encerrada') &&
            e.confirmedAt <= at &&
            (e.endedAt === null || e.endedAt > at),
        ),
      )
      .map((r) => r.profileId)
      .sort()
  }

  async recordResults(
    assignment: Pick<AssignmentRecord, 'id' | 'institutionId'>,
    results: readonly AssignmentResultRecord[],
  ): Promise<number> {
    let inserted = 0
    for (const r of results) {
      if (
        !this.db.recipients.some(
          (x) => x.assignmentId === assignment.id && x.profileId === r.profileId,
        )
      )
        throw new Error('FK 23503 destinatário')
      if (
        this.db.results.some((x) => x.assignmentId === assignment.id && x.profileId === r.profileId)
      )
        continue // ON CONFLICT DO NOTHING
      this.checkResult(r)
      this.db.results.push({
        ...r,
        assignmentId: assignment.id,
        institutionId: assignment.institutionId,
      })
      inserted += 1
    }
    return inserted
  }

  /** Os CHECKs de `assignment_results`. */
  private checkResult(r: AssignmentResultRecord): void {
    const rules: [string, boolean][] = [
      ['did_lessons', r.didLessons === (r.lessonsTotal > 0 && r.lessonsDone === r.lessonsTotal)],
      ['met_objectives', (r.metObjectives === null) === (r.objectivesTotal === 0)],
      ['quiz_score', (r.quizBestScore === null) === (r.quizzesTotal === 0)],
      [
        'dates',
        (r.lessonsDoneAt === null || r.didLessons) &&
          (r.objectivesMetAt === null || r.metObjectives === true),
      ],
      ['grade', r.grade === null || (r.grade >= 0 && r.grade <= 10)],
    ]
    for (const [rule, ok] of rules)
      if (!ok) throw new CheckViolation(`assignment_results_${rule}_check`)
  }

  async markRecorded(assignmentId: string, close: boolean, at: Date): Promise<boolean> {
    const found = this.find(assignmentId)
    if (!found || found.resultsRecordedAt !== null) return false
    this.db.save({
      ...found,
      resultsRecordedAt: at.toISOString(),
      closedAt: close ? at.toISOString() : found.closedAt,
      updatedAt: at.toISOString(),
    })
    return true
  }

  async recordResultsOnce(
    assignment: Pick<AssignmentRecord, 'id' | 'institutionId'>,
    results: readonly AssignmentResultRecord[],
    opts: { close: boolean; at: Date; expectedDueAt: string | null },
  ): Promise<'recorded' | 'already' | 'stale'> {
    const found = this.find(assignment.id)
    if (!found || found.resultsRecordedAt !== null) return 'already'
    if (found.dueAt !== opts.expectedDueAt) return 'stale'
    await this.recordResults(assignment, results)
    const close = opts.close || found.status === 'encerrada'
    const at = opts.at.toISOString()
    this.db.save({
      ...found,
      resultsRecordedAt: at,
      closedAt: close ? at : found.closedAt,
      resultNextAttemptAt: null,
      updatedAt: at,
    })
    return 'recorded'
  }

  async addResultAttempt(assignmentId: string, nextAttemptAt: Date): Promise<number> {
    const found = this.find(assignmentId)
    if (!found) return 0
    this.db.save({
      ...found,
      resultAttempts: found.resultAttempts + 1,
      resultNextAttemptAt: nextAttemptAt.toISOString(),
    })
    return found.resultAttempts + 1
  }

  async lateTargets(assignmentId: string): Promise<AssignmentResultRecord[]> {
    return this.db.results
      .filter(
        (r) => r.assignmentId === assignmentId && (!r.didLessons || r.metObjectives === false),
      )
      .filter((r) =>
        this.db.enrollments.some(
          (e) =>
            e.institutionId === r.institutionId &&
            e.profileId === r.profileId &&
            e.status === 'confirmada',
        ),
      )
      .map(({ assignmentId: _a, institutionId: _i, ...r }) => ({ ...r }))
  }

  async updateLate(assignmentId: string, result: AssignmentResultRecord): Promise<void> {
    const index = this.db.results.findIndex(
      (r) => r.assignmentId === assignmentId && r.profileId === result.profileId,
    )
    const current = this.db.results[index]
    if (!current) return
    this.checkResult(result)
    this.db.results[index] = {
      ...current,
      lessonsTotal: result.lessonsTotal,
      lessonsDone: result.lessonsDone,
      lessonsDoneAt: result.lessonsDoneAt,
      objectivesTotal: result.objectivesTotal,
      objectivesPassed: result.objectivesPassed,
      objectivesMetAt: result.objectivesMetAt,
      quizzesTotal: result.quizzesTotal,
      quizzesPassed: result.quizzesPassed,
      quizBestScore: result.quizBestScore,
      verifications: result.verifications,
      didLessons: result.didLessons,
      metObjectives: result.metObjectives,
      updatedAt: result.updatedAt,
    }
  }

  async touch(assignmentId: string, at: Date): Promise<void> {
    const found = this.find(assignmentId)
    if (found) this.db.save({ ...found, updatedAt: at.toISOString() })
  }

  async close(assignmentId: string, at: Date): Promise<boolean> {
    const found = this.find(assignmentId)
    if (!found || found.resultsRecordedAt === null || found.closedAt !== null) return false
    this.db.save({ ...found, closedAt: at.toISOString(), updatedAt: at.toISOString() })
    return true
  }

  async adminList(
    institutionId: string,
    now: Date,
    limit: number,
  ): Promise<InstitutionAssignmentsAdminView | null> {
    if (!this.db.institutions.has(institutionId)) return null
    const counts: Record<AssignmentPhase, number> = emptyPhaseCounts()
    const rows = this.db.assignments
      .filter((a) => a.institutionId === institutionId && a.endedReason !== 'descartada')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const items = rows.map((a) => {
      const phase = assignmentPhase(a, now)
      counts[phase] += 1
      return {
        id: a.id,
        kind: a.kind,
        lessonSetTitle: a.lessonSetTitle,
        recipients:
          a.status === 'rascunho'
            ? a.draftProfileIds.length
            : this.db.recipients.filter((r) => r.assignmentId === a.id).length,
        phase,
        startsAt: a.startsAt,
        dueAt: a.dueAt,
        resultsRecordedAt: a.resultsRecordedAt,
        createdByRole: a.createdByRole,
      }
    })
    return { counts, items: items.slice(0, limit) }
  }
}

// ── O members de mentira: as evidências com o corte ─────────────────────────────────────────

interface LessonWorld {
  title: string | null
  available: boolean
  objectives: LessonEvidenceObjective[]
  quizzes: number
}

interface ProfileLessonWorld {
  opened: boolean
  completedAt: string | null
  verifications: string[]
  /** As verificações que cumpriram cada objetivo (`sectionId:checkId` → instantes). */
  passes: Map<string, string[]>
  /** As tentativas de quiz por bloco (`índice` → {nota, passou, quando}). */
  quiz: Map<number, { score: number; passed: boolean; at: string }[]>
}

/**
 * As evidências de mentira (o que o members guarda), lidas com o corte `until` como a rota de
 * verdade: só o que aconteceu até o corte conta; o começo não corta.
 */
export class FakeEvidenceWorld {
  readonly lessons = new Map<string, LessonWorld>()
  private readonly facts = new Map<string, ProfileLessonWorld>()

  lesson(id: string, input: Partial<LessonWorld> = {}): void {
    this.lessons.set(id, {
      title: input.title ?? `Aula ${id.slice(-2)}`,
      available: input.available ?? true,
      objectives: input.objectives ?? [],
      quizzes: input.quizzes ?? 0,
    })
  }

  private of(profileId: string, lessonId: string): ProfileLessonWorld {
    const key = `${profileId}:${lessonId}`
    let found = this.facts.get(key)
    if (!found) {
      found = {
        opened: false,
        completedAt: null,
        verifications: [],
        passes: new Map(),
        quiz: new Map(),
      }
      this.facts.set(key, found)
    }
    return found
  }

  open(profileId: string, lessonId: string): void {
    this.of(profileId, lessonId).opened = true
  }

  complete(profileId: string, lessonId: string, at: string): void {
    const f = this.of(profileId, lessonId)
    f.opened = true
    f.completedAt ??= at
  }

  /** Uma verificação do projeto, cumprindo os objetivos dados (`sectionId:checkId`). */
  verify(profileId: string, lessonId: string, at: string, passed: string[] = []): void {
    const f = this.of(profileId, lessonId)
    f.opened = true
    f.verifications.push(at)
    for (const key of passed) f.passes.set(key, [...(f.passes.get(key) ?? []), at])
  }

  quizAttempt(profileId: string, lessonId: string, block: number, score: number, at: string): void {
    const f = this.of(profileId, lessonId)
    f.quiz.set(block, [...(f.quiz.get(block) ?? []), { score, passed: score >= 70, at }])
  }

  respond = (input: LessonEvidenceCall): LessonEvidenceResponse => {
    const until = Date.parse(input.until)
    const within = (at: string | null) => at !== null && Date.parse(at) <= until
    return {
      until: input.until,
      lessons: input.lessonIds.map((lessonId) => {
        const lesson = this.lessons.get(lessonId)
        if (!lesson) return { lessonId, title: null, available: false, objectives: [], quizzes: 0 }
        return {
          lessonId,
          title: lesson.title,
          available: lesson.available,
          objectives: lesson.available ? lesson.objectives.map((o) => ({ ...o })) : [],
          quizzes: lesson.available ? lesson.quizzes : 0,
        }
      }),
      profiles: input.profileIds.map((profileId) => ({
        profileId,
        lessons: input.lessonIds.map((lessonId) => {
          const lesson = this.lessons.get(lessonId)
          const f = this.facts.get(`${profileId}:${lessonId}`)
          const zero = {
            lessonId,
            opened: false,
            completedAt: null,
            verifications: 0,
            lastVerificationAt: null,
            objectives: [],
            quiz: { passed: 0, scoreSum: 0, attempts: 0, passedAt: null },
          }
          if (!lesson?.available || !f)
            return { ...zero, opened: Boolean(f?.opened && lesson?.available) }
          const verifications = f.verifications.filter(within).sort()
          let passed = 0
          let scoreSum = 0
          let attempts = 0
          const passedAts: string[] = []
          for (let block = 0; block < lesson.quizzes; block++) {
            const tries = (f.quiz.get(block) ?? []).filter((t) => within(t.at))
            attempts += tries.length
            scoreSum += tries.reduce((best, t) => Math.max(best, t.score), 0)
            const first = tries.filter((t) => t.passed).sort((a, b) => a.at.localeCompare(b.at))[0]
            if (first) {
              passed += 1
              passedAts.push(first.at)
            }
          }
          return {
            lessonId,
            opened: f.opened,
            completedAt: within(f.completedAt) ? f.completedAt : null,
            verifications: verifications.length,
            lastVerificationAt: verifications.at(-1) ?? null,
            objectives: lesson.objectives.map((o) => {
              const firstPass = (f.passes.get(`${o.sectionId}:${o.checkId}`) ?? [])
                .filter(within)
                .sort()[0]
              const tries = firstPass
                ? verifications.filter((v) => v <= firstPass).length
                : verifications.length
              return {
                sectionId: o.sectionId,
                checkId: o.checkId,
                passedAt: firstPass ?? null,
                tries,
              }
            }),
            quiz: {
              passed,
              scoreSum,
              attempts,
              passedAt:
                lesson.quizzes > 0 && passed === lesson.quizzes
                  ? (passedAts.sort().at(-1) ?? null)
                  : null,
            },
          }
        }),
      })),
    }
  }
}

/** Um conjunto usável no members de mentira (as aulas com o número na ordem). */
export function lessonSetOption(
  id: string,
  lessonIds: readonly string[],
  title = 'A Chave do Farol, aulas 1 a 3',
): LessonSetOption {
  return {
    id,
    title,
    description: null,
    meetings: null,
    course: {
      id: '99999999-0000-4000-8000-000000000001',
      title: 'A Chave do Farol',
      slug: 'chave',
    },
    lessons: lessonIds.map((lessonId, i) => ({
      id: lessonId,
      number: i + 1,
      title: `Aula ${i + 1}`,
    })),
    skills: ['passos'],
  }
}

/**
 * A borda de mentira do lote 18: o `FakeInstitutionsGateway` com os conjuntos (`sets`) e as
 * evidências (`world`) programáveis; `membersDown` derruba o members, `evidenceStatus` força a
 * resposta e `evidenceBody` troca o corpo (resposta torta).
 */
export class FakeAssignmentsGateway extends FakeInstitutionsGateway {
  readonly sets = new Map<string, { set: LessonSetOption; usable: boolean; draft?: boolean }>()
  readonly evidenceCalls: LessonEvidenceCall[] = []
  evidenceStatus: number | null = null
  /** Força a resposta de UMA chamada (ex.: um 400 só para as aulas de uma tarefa). */
  evidenceStatusFor: ((input: LessonEvidenceCall) => number | null) | null = null
  evidenceBody: unknown = undefined
  /** Roda antes de responder as evidências (para segurar uma volta do ciclo no meio). */
  beforeEvidence: (() => Promise<void>) | null = null

  constructor(readonly world: FakeEvidenceWorld) {
    super()
  }

  override async lessonSets(): Promise<GatewayResult> {
    if (this.membersDown) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    return {
      status: 200,
      body: { sets: [...this.sets.values()].filter((s) => s.usable && !s.draft).map((s) => s.set) },
    }
  }

  override async lessonSet(lessonSetId: string): Promise<GatewayResult> {
    if (this.membersDown) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    const found = this.sets.get(lessonSetId)
    if (!found || found.draft)
      return { status: 404, body: { error: { code: 'LESSON_SET_NOT_FOUND' } } }
    return { status: 200, body: { set: found.set, usable: found.usable } }
  }

  override async lessonEvidence(input: LessonEvidenceCall): Promise<GatewayResult> {
    this.evidenceCalls.push({
      ...input,
      lessonIds: [...input.lessonIds],
      profileIds: [...input.profileIds],
    })
    if (this.beforeEvidence) await this.beforeEvidence()
    if (this.membersDown) return { status: 502, body: { error: { code: 'GATEWAY_UNREACHABLE' } } }
    if (this.evidenceStatus !== null) return { status: this.evidenceStatus, body: null }
    const forced = this.evidenceStatusFor?.(input) ?? null
    if (forced !== null) return { status: forced, body: null }
    if (this.evidenceBody !== undefined) return { status: 200, body: this.evidenceBody }
    return { status: 200, body: this.world.respond(input) }
  }
}

/** O logger que grava (o teste confere o alerta da 3ª falha e que nenhum perfil vai ao log). */
export function recordingLogger() {
  const lines: { level: string; event: string; fields: Record<string, unknown> }[] = []
  const at =
    (level: string) =>
    (event: string, fields: Record<string, unknown> = {}) =>
      lines.push({ level, event, fields })
  return {
    lines,
    logger: { debug: at('debug'), info: at('info'), warn: at('warn'), error: at('error') },
  }
}

/** O serviço montado sobre os falsos, com o relógio falso e a trava programável. */
export function assignmentHarness(startIso = '2026-09-02T15:00:00.000Z') {
  const clock = new FakeClock(Date.parse(startIso))
  const db = new InMemoryAssignmentDb(clock)
  const world = new FakeEvidenceWorld()
  const gateway = new FakeAssignmentsGateway(world)
  const system = new InMemoryAssignmentSystem(db)
  const log = recordingLogger()
  const lock = { busy: false }
  const service = new InstitutionAssignmentService({
    tenant: (institutionId) => new InMemoryAssignmentTenant(db, institutionId),
    system,
    gateway,
    lock: async (work) => {
      if (lock.busy) return false
      await work()
      return true
    },
    logger: log.logger,
    clock: clock.now,
  })
  return { clock, db, world, gateway, system, log, lock, service, silentLogger }
}

export { iso as isoOf }
