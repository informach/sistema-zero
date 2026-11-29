import {
  ASSIGNMENT_OPEN_STATUSES,
  ASSIGNMENT_PHASES,
  type AssignableChildView,
  type AssignmentLessonRef,
  type AssignmentListState,
  assignmentPhase,
  type InstitutionAssignmentsAdminView,
} from '@sistemazero/core/institutions'
import {
  and,
  asc,
  desc,
  eq,
  exists,
  gt,
  inArray,
  isNotNull,
  isNull,
  lte,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import type { PgUpdateSetSource } from 'drizzle-orm/pg-core'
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
} from '../../../domain/assignment'
import type { Database } from './db'
import { isUniqueViolation, uniqueConstraintName } from './pg-errors'
import {
  assignmentRecipients,
  assignmentResults,
  assignments,
  enrollments,
  institutions,
} from './schema'
import { type Transaction, withInstitution, withStaff } from './tenant'

type AssignmentRow = typeof assignments.$inferSelect
type ResultRow = typeof assignmentResults.$inferSelect

const OPEN = [...ASSIGNMENT_OPEN_STATUSES]
/** As linhas do Admin e da lista nunca mostram o rascunho jogado fora. */
const NOT_DISCARDED = sql`coalesce(${assignments.endedReason}, '') <> 'descartada'`
const COLLATOR = new Intl.Collator('pt-BR', { sensitivity: 'base' })

function iso(value: Date | null): string | null {
  return value?.toISOString() ?? null
}

function lessonsOf(raw: unknown): AssignmentLessonRef[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item) => {
    if (typeof item !== 'object' || item === null) return []
    const { id, number, title } = item as Record<string, unknown>
    if (typeof id !== 'string' || typeof title !== 'string') return []
    return [{ id, number: typeof number === 'number' ? number : null, title }]
  })
}

/** A linha de `assignments` como registro (lote 19: a área lê os planos pela mesma régua). */
export function assignmentRecord(row: AssignmentRow): AssignmentRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    kind: row.kind,
    status: row.status,
    endedReason: row.endedReason,
    requestId: row.requestId,
    createdBy: row.createdBy,
    createdByName: row.createdByName,
    createdByRole: row.createdByRole,
    lessonSetId: row.lessonSetId,
    lessonSetTitle: row.lessonSetTitle,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    lessonIds: [...row.lessonIds],
    lessons: lessonsOf(row.lessons),
    draftProfileIds: [...row.draftProfileIds],
    planProfileId: row.planProfileId,
    startsAt: iso(row.startsAt),
    dueAt: iso(row.dueAt),
    passedAt: iso(row.passedAt),
    acceptLate: row.acceptLate,
    grading: row.grading,
    objective: row.objective,
    weeklyLessons: row.weeklyLessons,
    reviewOn: row.reviewOn,
    focusSkills: [...row.focusSkills],
    endedAt: iso(row.endedAt),
    endedBy: row.endedBy,
    resultsRecordedAt: iso(row.resultsRecordedAt),
    closedAt: iso(row.closedAt),
    resultAttempts: row.resultAttempts,
    resultNextAttemptAt: iso(row.resultNextAttemptAt),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function resultRecord(row: ResultRow): AssignmentResultRecord {
  return {
    profileId: row.profileId,
    recordedAt: row.recordedAt.toISOString(),
    cutoffAt: row.cutoffAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    lessonsTotal: row.lessonsTotal,
    lessonsDone: row.lessonsDone,
    lessonsDoneAt: iso(row.lessonsDoneAt),
    objectivesTotal: row.objectivesTotal,
    objectivesPassed: row.objectivesPassed,
    objectivesMetAt: iso(row.objectivesMetAt),
    quizzesTotal: row.quizzesTotal,
    quizzesPassed: row.quizzesPassed,
    quizBestScore: row.quizBestScore,
    verifications: row.verifications,
    didLessons: row.didLessons,
    metObjectives: row.metObjectives,
    onTime: row.onTime,
    doneBeforeStart: row.doneBeforeStart,
    // `numeric` volta como texto do driver.
    grade: row.grade === null ? null : Number(row.grade),
  }
}

/** Os campos do retrato (criar, mudar o conjunto do rascunho, passar). */
function snapshotColumns(snapshot: AssignmentSnapshot) {
  return {
    lessonSetId: snapshot.lessonSetId,
    lessonSetTitle: snapshot.lessonSetTitle,
    courseId: snapshot.courseId,
    courseTitle: snapshot.courseTitle,
    lessonIds: snapshot.lessons.map((lesson) => lesson.id),
    lessons: snapshot.lessons.map((lesson) => ({ ...lesson })),
  }
}

/** O filtro do papel (autorização, não isolamento). ⚠️ Nomes escritos no `sql` cru. */
function scopeWhere(filter: AssignmentScopeFilter) {
  if (filter.scope === 'proprias') return eq(assignments.createdBy, filter.userId)
  if (filter.scope === 'atendidas')
    return and(
      eq(assignments.kind, 'plano'),
      sql`exists (select 1 from "institutions"."enrollments" e where e.profile_id = "assignments"."plan_profile_id" and e.status = 'confirmada' and e.professional_user_id = ${filter.userId})`,
    )
  return undefined
}

function stateWhere(state: AssignmentListState) {
  return state === 'encerradas'
    ? and(eq(assignments.status, 'encerrada'), eq(assignments.endedReason, 'encerrada'))
    : inArray(assignments.status, OPEN)
}

/**
 * As crianças com a inscrição CONFIRMADA na instituição (no papel do espaço, a política filtra), uma
 * por perfil (a confirmação mais recente); com `reach.professionalUserId`, só as que ele atende.
 */
async function confirmedChildren(
  tx: Transaction,
  profileIds: readonly string[],
  reach: ChildReach,
): Promise<Map<string, string>> {
  if (profileIds.length === 0) return new Map()
  const rows = await tx
    .selectDistinctOn([enrollments.profileId], {
      profileId: enrollments.profileId,
      enrollmentId: enrollments.id,
    })
    .from(enrollments)
    .where(
      and(
        eq(enrollments.status, 'confirmada'),
        inArray(enrollments.profileId, [...profileIds]),
        reach.professionalUserId
          ? eq(enrollments.professionalUserId, reach.professionalUserId)
          : undefined,
      ),
    )
    .orderBy(asc(enrollments.profileId), desc(enrollments.confirmedAt))
  const out = new Map<string, string>()
  for (const row of rows) if (row.profileId) out.set(row.profileId, row.enrollmentId)
  return out
}

/**
 * As inscrições que a vista da tarefa pode mostrar: só `confirmada` e `encerrada` (a pendente e a
 * cancelada contariam quem ainda não pagou e nunca aparecem no espaço; lotes 14 e 19).
 */
const VISIBLE_ENROLLMENT = inArray(enrollments.status, ['confirmada', 'encerrada'])

/**
 * As crianças, os resultados e (no rascunho) as escolhidas de cada tarefa, numa leitura por tipo.
 * Cada criança é lida pela inscrição DO PERFIL na instituição (a confirmada primeiro, senão a
 * encerrada mais nova): quem sai e volta (inscrição nova confirmada) continua ativo na tarefa,
 * mesmo com o destinatário guardando a inscrição antiga.
 */
async function aggregates(tx: Transaction, rows: AssignmentRow[]): Promise<AssignmentAggregate[]> {
  if (rows.length === 0) return []
  const ids = rows.map((row) => row.id)
  const recipientRows = await tx
    .select({
      assignmentId: assignmentRecipients.assignmentId,
      profileId: assignmentRecipients.profileId,
    })
    .from(assignmentRecipients)
    .where(inArray(assignmentRecipients.assignmentId, ids))
  const resultRows = await tx
    .select()
    .from(assignmentResults)
    .where(inArray(assignmentResults.assignmentId, ids))
  const profiles = [
    ...new Set([
      ...recipientRows.map((r) => r.profileId),
      ...rows.filter((r) => r.status === 'rascunho').flatMap((r) => r.draftProfileIds),
    ]),
  ]
  const enrollmentRows =
    profiles.length === 0
      ? []
      : await tx
          .selectDistinctOn([enrollments.profileId], {
            profileId: enrollments.profileId,
            enrollmentId: enrollments.id,
            childName: enrollments.childName,
            grade: enrollments.grade,
            status: enrollments.status,
            professionalUserId: enrollments.professionalUserId,
          })
          .from(enrollments)
          .where(and(inArray(enrollments.profileId, profiles), VISIBLE_ENROLLMENT))
          .orderBy(
            asc(enrollments.profileId),
            sql`(${enrollments.status} = 'confirmada') desc`,
            desc(enrollments.createdAt),
          )
  const byProfile = new Map(enrollmentRows.map((r) => [r.profileId ?? '', r]))
  const recipientOf = (profileId: string): AssignmentRecipientRecord[] => {
    const found = byProfile.get(profileId)
    if (!found) return []
    return [
      {
        profileId,
        enrollmentId: found.enrollmentId,
        childName: found.childName,
        grade: found.grade,
        active: found.status === 'confirmada',
        professionalUserId: found.professionalUserId,
      },
    ]
  }
  return rows.map((row) => {
    const recipients =
      row.status === 'rascunho'
        ? row.draftProfileIds.flatMap(recipientOf)
        : recipientRows
            .filter((r) => r.assignmentId === row.id)
            .flatMap((r) => recipientOf(r.profileId))
            .sort(
              (a, b) =>
                COLLATOR.compare(a.childName, b.childName) ||
                a.profileId.localeCompare(b.profileId),
            )
    return {
      assignment: assignmentRecord(row),
      recipients,
      results: resultRows.filter((r) => r.assignmentId === row.id).map(resultRecord),
    }
  })
}

/** Grava as crianças ao passar (a inscrição de cada uma, conferida na mesma transação). */
async function insertRecipients(
  tx: Transaction,
  assignmentId: string,
  institutionId: string,
  byProfile: ReadonlyMap<string, string>,
  profileIds: readonly string[],
): Promise<void> {
  if (profileIds.length === 0) return
  await tx.insert(assignmentRecipients).values(
    profileIds.map((profileId) => ({
      assignmentId,
      institutionId,
      profileId,
      enrollmentId: byProfile.get(profileId) ?? '',
    })),
  )
}

/**
 * A porta do ESPAÇO da instituição (`withInstitution`). ⚠️ As consultas não filtram por
 * `institution_id`: quem filtra é a política de linha do banco. O filtro do papel é autorização.
 */
export class DrizzleAssignmentTenantRepository implements AssignmentTenantRepository {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  private run<T>(fn: (tx: Transaction) => Promise<T>): Promise<T> {
    return withInstitution(this.db, this.institutionId, fn)
  }

  institution(): Promise<AssignmentInstitution | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select({
          id: institutions.id,
          name: institutions.name,
          kind: institutions.kind,
          status: institutions.status,
          contractModes: institutions.contractModes,
        })
        .from(institutions)
        .limit(1)
      return row ? { ...row, contractModes: [...row.contractModes] } : null
    })
  }

  findByRequestId(requestId: string): Promise<AssignmentRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select()
        .from(assignments)
        .where(eq(assignments.requestId, requestId))
        .limit(1)
      return row ? assignmentRecord(row) : null
    })
  }

  find(assignmentId: string): Promise<AssignmentAggregate | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select()
        .from(assignments)
        .where(eq(assignments.id, assignmentId))
        .limit(1)
      if (!row) return null
      const [aggregate] = await aggregates(tx, [row])
      return aggregate ?? null
    })
  }

  async reaches(assignment: AssignmentRecord, filter: AssignmentScopeFilter): Promise<boolean> {
    if (filter.scope === 'todas') return true
    if (filter.scope === 'proprias') return assignment.createdBy === filter.userId
    const planProfileId = assignment.planProfileId
    if (assignment.kind !== 'plano' || !planProfileId) return false
    return this.run(async (tx) => {
      const [row] = await tx
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(
          and(
            eq(enrollments.profileId, planProfileId),
            eq(enrollments.status, 'confirmada'),
            eq(enrollments.professionalUserId, filter.userId),
          ),
        )
        .limit(1)
      return Boolean(row)
    })
  }

  list(
    filter: AssignmentScopeFilter,
    state: AssignmentListState,
    limit: number,
  ): Promise<AssignmentAggregate[]> {
    return this.run(async (tx) => {
      const rows = await tx
        .select()
        .from(assignments)
        .where(and(stateWhere(state), NOT_DISCARDED, scopeWhere(filter)))
        .orderBy(desc(assignments.createdAt), desc(assignments.id))
        .limit(limit)
      return aggregates(tx, rows)
    })
  }

  assignableChildren(reach: ChildReach, limit: number): Promise<AssignableChildView[]> {
    return this.run(async (tx) => {
      const rows = await tx
        .selectDistinctOn([enrollments.profileId], {
          profileId: enrollments.profileId,
          name: enrollments.childName,
          grade: enrollments.grade,
        })
        .from(enrollments)
        .where(
          and(
            eq(enrollments.status, 'confirmada'),
            isNotNull(enrollments.profileId),
            reach.professionalUserId
              ? eq(enrollments.professionalUserId, reach.professionalUserId)
              : undefined,
          ),
        )
        .orderBy(asc(enrollments.profileId), desc(enrollments.confirmedAt))
      const children = rows
        .filter((row): row is typeof row & { profileId: string } => row.profileId !== null)
        .sort((a, b) => COLLATOR.compare(a.name, b.name) || a.profileId.localeCompare(b.profileId))
        .slice(0, limit)
      if (children.length === 0) return []
      const plans = await tx
        .select({ id: assignments.id, profileId: assignments.planProfileId })
        .from(assignments)
        .where(
          and(
            eq(assignments.kind, 'plano'),
            inArray(assignments.status, OPEN),
            inArray(
              assignments.planProfileId,
              children.map((c) => c.profileId),
            ),
          ),
        )
      const planByProfile = new Map(plans.map((p) => [p.profileId ?? '', p.id]))
      return children.map((child) => ({
        profileId: child.profileId,
        name: child.name,
        grade: child.grade,
        openPlanId: planByProfile.get(child.profileId) ?? null,
      }))
    })
  }

  async create(input: NewAssignment, reach: ChildReach): Promise<CreateAssignmentOutcome> {
    try {
      return await this.run(async (tx): Promise<CreateAssignmentOutcome> => {
        if (input.requestId) {
          const [existing] = await tx
            .select()
            .from(assignments)
            .where(eq(assignments.requestId, input.requestId))
            .limit(1)
          if (existing) return { outcome: 'request-exists', assignment: assignmentRecord(existing) }
        }
        const byProfile = await confirmedChildren(tx, input.profileIds, reach)
        if (input.profileIds.some((id) => !byProfile.has(id)))
          return { outcome: 'child-out-of-reach' }
        const [row] = await tx
          .insert(assignments)
          .values({
            institutionId: this.institutionId,
            kind: input.kind,
            status: input.pass ? 'ativa' : 'rascunho',
            requestId: input.requestId,
            createdBy: input.createdBy,
            createdByName: input.createdByName,
            createdByRole: input.createdByRole,
            ...snapshotColumns(input.snapshot),
            draftProfileIds: input.pass ? [] : input.profileIds,
            planProfileId: input.kind === 'plano' ? (input.profileIds[0] ?? null) : null,
            startsAt: input.startsAt,
            dueAt: input.dueAt,
            passedAt: input.pass ? input.now : null,
            acceptLate: input.acceptLate,
            grading: input.grading,
            objective: input.objective,
            weeklyLessons: input.weeklyLessons,
            reviewOn: input.reviewOn,
            focusSkills: input.focusSkills,
            createdAt: input.now,
            updatedAt: input.now,
          })
          .returning()
        if (!row) throw new Error('Tarefa não gravada')
        if (input.pass)
          await insertRecipients(tx, row.id, this.institutionId, byProfile, input.profileIds)
        return { outcome: 'created', assignment: assignmentRecord(row) }
      })
    } catch (error) {
      if (!isUniqueViolation(error)) throw error
      if (uniqueConstraintName(error) === 'assignments_open_plan_uq')
        return { outcome: 'plan-open' }
      // O mesmo `requestId` ao mesmo tempo: a outra criação venceu; relê e devolve a mesma.
      if (input.requestId) {
        const existing = await this.findByRequestId(input.requestId)
        if (existing) return { outcome: 'request-exists', assignment: existing }
      }
      throw error
    }
  }

  async updateDraft(
    assignmentId: string,
    changes: DraftChanges,
    reach: ChildReach,
  ): Promise<UpdateDraftOutcome> {
    try {
      return await this.run(async (tx): Promise<UpdateDraftOutcome> => {
        const [row] = await tx
          .select()
          .from(assignments)
          .where(eq(assignments.id, assignmentId))
          .for('update')
          .limit(1)
        if (row?.status !== 'rascunho') return { outcome: 'not-draft' }
        const set: PgUpdateSetSource<typeof assignments> = { updatedAt: sql`now()` }
        if (changes.profileIds !== undefined) {
          const byProfile = await confirmedChildren(tx, changes.profileIds, reach)
          if (changes.profileIds.some((id) => !byProfile.has(id)))
            return { outcome: 'child-out-of-reach' }
          set.draftProfileIds = changes.profileIds
          if (row.kind === 'plano') set.planProfileId = changes.profileIds[0] ?? row.planProfileId
        }
        if (changes.snapshot) Object.assign(set, snapshotColumns(changes.snapshot))
        if (changes.startsAt !== undefined) set.startsAt = changes.startsAt
        if (changes.dueAt !== undefined) set.dueAt = changes.dueAt
        if (changes.acceptLate !== undefined) set.acceptLate = changes.acceptLate
        if (changes.grading !== undefined) set.grading = changes.grading
        if (changes.objective !== undefined) set.objective = changes.objective
        if (changes.weeklyLessons !== undefined) set.weeklyLessons = changes.weeklyLessons
        if (changes.reviewOn !== undefined) set.reviewOn = changes.reviewOn
        if (changes.focusSkills !== undefined) set.focusSkills = changes.focusSkills
        const [updated] = await tx
          .update(assignments)
          .set(set)
          .where(and(eq(assignments.id, assignmentId), eq(assignments.status, 'rascunho')))
          .returning()
        if (!updated) return { outcome: 'not-draft' }
        return { outcome: 'updated', assignment: assignmentRecord(updated) }
      })
    } catch (error) {
      if (isUniqueViolation(error) && uniqueConstraintName(error) === 'assignments_open_plan_uq')
        return { outcome: 'plan-open' }
      throw error
    }
  }

  updateActive(assignmentId: string, changes: ActiveChanges): Promise<AssignmentRecord | null> {
    return this.run(async (tx) => {
      const set: PgUpdateSetSource<typeof assignments> = { updatedAt: sql`now()` }
      if (changes.dueAt !== undefined) set.dueAt = changes.dueAt
      if (changes.acceptLate !== undefined) set.acceptLate = changes.acceptLate
      if (changes.objective !== undefined) set.objective = changes.objective
      if (changes.weeklyLessons !== undefined) set.weeklyLessons = changes.weeklyLessons
      if (changes.reviewOn !== undefined) set.reviewOn = changes.reviewOn
      if (changes.focusSkills !== undefined) set.focusSkills = changes.focusSkills
      const [row] = await tx
        .update(assignments)
        .set(set)
        .where(
          and(
            eq(assignments.id, assignmentId),
            eq(assignments.status, 'ativa'),
            // O prazo só muda antes de o resultado ser gravado (o ciclo pode gravar ao mesmo tempo).
            changes.dueAt !== undefined ? isNull(assignments.resultsRecordedAt) : undefined,
          ),
        )
        .returning()
      return row ? assignmentRecord(row) : null
    })
  }

  pass(
    assignmentId: string,
    input: { snapshot: AssignmentSnapshot; startsAt: Date; now: Date },
    reach: ChildReach,
  ): Promise<PassOutcome> {
    return this.run(async (tx): Promise<PassOutcome> => {
      const [row] = await tx
        .select()
        .from(assignments)
        .where(eq(assignments.id, assignmentId))
        .for('update')
        .limit(1)
      if (row?.status !== 'rascunho') return { outcome: 'not-draft' }
      const profileIds = [...row.draftProfileIds]
      const byProfile = await confirmedChildren(tx, profileIds, reach)
      if (profileIds.length === 0 || profileIds.some((id) => !byProfile.has(id)))
        return { outcome: 'child-out-of-reach' }
      const [updated] = await tx
        .update(assignments)
        .set({
          ...snapshotColumns(input.snapshot),
          status: 'ativa',
          passedAt: input.now,
          startsAt: input.startsAt,
          draftProfileIds: [],
          updatedAt: input.now,
        })
        .where(and(eq(assignments.id, assignmentId), eq(assignments.status, 'rascunho')))
        .returning()
      if (!updated) return { outcome: 'not-draft' }
      await insertRecipients(tx, updated.id, updated.institutionId, byProfile, profileIds)
      return { outcome: 'passed', assignment: assignmentRecord(updated) }
    })
  }

  end(assignmentId: string, actorId: string, at: Date): Promise<AssignmentRecord | null> {
    return this.run(async (tx) => {
      const [row] = await tx
        .select()
        .from(assignments)
        .where(eq(assignments.id, assignmentId))
        .for('update')
        .limit(1)
      if (!row || row.status === 'encerrada') return null
      const draft = row.status === 'rascunho'
      const [updated] = await tx
        .update(assignments)
        .set({
          status: 'encerrada',
          endedReason: draft ? 'descartada' : 'encerrada',
          endedAt: at,
          endedBy: actorId,
          draftProfileIds: [],
          // Encerrar depois do resultado gravado (no prazo) fecha a janela do atraso.
          closedAt: !draft && row.resultsRecordedAt ? (row.closedAt ?? at) : row.closedAt,
          updatedAt: at,
        })
        .where(and(eq(assignments.id, assignmentId), eq(assignments.status, row.status)))
        .returning()
      return updated ? assignmentRecord(updated) : null
    })
  }
}

export function assignmentTenantFactory(db: Database) {
  return (institutionId: string): AssignmentTenantRepository =>
    new DrizzleAssignmentTenantRepository(db, institutionId)
}

/** Só as tarefas que já podem tentar gravar de novo (a espera depois de uma falha venceu). */
function retryDue(now: Date) {
  return or(isNull(assignments.resultNextAttemptAt), lte(assignments.resultNextAttemptAt, now))
}

/** `INSERT ... ON CONFLICT (assignment_id, profile_id) DO NOTHING`: o primeiro fica. */
async function insertResults(
  tx: Transaction,
  assignment: Pick<AssignmentRecord, 'id' | 'institutionId'>,
  results: readonly AssignmentResultRecord[],
): Promise<number> {
  if (results.length === 0) return 0
  const rows = await tx
    .insert(assignmentResults)
    .values(
      results.map((r) => ({
        assignmentId: assignment.id,
        institutionId: assignment.institutionId,
        profileId: r.profileId,
        cutoffAt: new Date(r.cutoffAt),
        recordedAt: new Date(r.recordedAt),
        updatedAt: new Date(r.updatedAt),
        lessonsTotal: r.lessonsTotal,
        lessonsDone: r.lessonsDone,
        objectivesTotal: r.objectivesTotal,
        objectivesPassed: r.objectivesPassed,
        quizzesTotal: r.quizzesTotal,
        quizzesPassed: r.quizzesPassed,
        quizBestScore: r.quizBestScore,
        verifications: r.verifications,
        lessonsDoneAt: r.lessonsDoneAt ? new Date(r.lessonsDoneAt) : null,
        objectivesMetAt: r.objectivesMetAt ? new Date(r.objectivesMetAt) : null,
        didLessons: r.didLessons,
        metObjectives: r.metObjectives,
        onTime: r.onTime,
        doneBeforeStart: r.doneBeforeStart,
        grade: r.grade === null ? null : r.grade.toFixed(1),
      })),
    )
    // O primeiro fica: repetir (outra réplica, outra volta) não muda nada.
    .onConflictDoNothing({ target: [assignmentResults.assignmentId, assignmentResults.profileId] })
    .returning({ profileId: assignmentResults.profileId })
  return rows.length
}

/**
 * A porta do SISTEMA (`withStaff`): o ciclo, o Admin e a gravação do resultado. ⚠️ Toda consulta
 * filtra pelo id da tarefa ou pela instituição pedida: é a autorização.
 */
export class DrizzleAssignmentSystemRepository implements AssignmentSystemRepository {
  constructor(private readonly db: Database) {}

  findById(assignmentId: string): Promise<AssignmentRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select()
        .from(assignments)
        .where(eq(assignments.id, assignmentId))
        .limit(1)
      return row ? assignmentRecord(row) : null
    })
  }

  pendingDue(now: Date, limit: number): Promise<AssignmentRecord[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select()
        .from(assignments)
        .where(
          and(
            eq(assignments.status, 'ativa'),
            isNull(assignments.resultsRecordedAt),
            lte(assignments.dueAt, now),
            retryDue(now),
          ),
        )
        .orderBy(asc(assignments.dueAt), asc(assignments.id))
        .limit(limit)
      return rows.map(assignmentRecord)
    })
  }

  pendingEnded(now: Date, limit: number): Promise<AssignmentRecord[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select()
        .from(assignments)
        .where(
          and(
            eq(assignments.status, 'encerrada'),
            eq(assignments.endedReason, 'encerrada'),
            isNull(assignments.resultsRecordedAt),
            retryDue(now),
          ),
        )
        .orderBy(asc(assignments.endedAt), asc(assignments.id))
        .limit(limit)
      return rows.map(assignmentRecord)
    })
  }

  lateOpen(limit: number): Promise<AssignmentRecord[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select()
        .from(assignments)
        .where(and(isNotNull(assignments.resultsRecordedAt), isNull(assignments.closedAt)))
        .orderBy(asc(assignments.updatedAt), asc(assignments.id))
        .limit(limit)
      return rows.map(assignmentRecord)
    })
  }

  recipientsAt(assignmentId: string, cutoff: Date): Promise<string[]> {
    return withStaff(this.db, async (tx) => {
      // Ativa no corte = alguma inscrição DO MESMO PERFIL, na mesma instituição, confirmada até o
      // corte e não encerrada antes dele (quem sai e volta continua). `Date` sempre pela coluna: no
      // `sql` cru o postgres-js mandaria o `Date` sem o serializador do drizzle.
      const activeAtCutoff = tx
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(
          and(
            eq(enrollments.institutionId, assignmentRecipients.institutionId),
            eq(enrollments.profileId, assignmentRecipients.profileId),
            isNotNull(enrollments.confirmedAt),
            lte(enrollments.confirmedAt, cutoff),
            or(isNull(enrollments.endedAt), gt(enrollments.endedAt, cutoff)),
          ),
        )
      const rows = await tx
        .select({ profileId: assignmentRecipients.profileId })
        .from(assignmentRecipients)
        .where(and(eq(assignmentRecipients.assignmentId, assignmentId), exists(activeAtCutoff)))
        .orderBy(asc(assignmentRecipients.profileId))
      return rows.map((row) => row.profileId)
    })
  }

  recordResults(
    assignment: Pick<AssignmentRecord, 'id' | 'institutionId'>,
    results: readonly AssignmentResultRecord[],
  ): Promise<number> {
    if (results.length === 0) return Promise.resolve(0)
    return withStaff(this.db, (tx) => insertResults(tx, assignment, results))
  }

  markRecorded(assignmentId: string, close: boolean, at: Date): Promise<boolean> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .update(assignments)
        .set({ resultsRecordedAt: at, ...(close ? { closedAt: at } : {}), updatedAt: at })
        .where(and(eq(assignments.id, assignmentId), isNull(assignments.resultsRecordedAt)))
        .returning({ id: assignments.id })
      return rows.length > 0
    })
  }

  recordResultsOnce(
    assignment: Pick<AssignmentRecord, 'id' | 'institutionId'>,
    results: readonly AssignmentResultRecord[],
    opts: { close: boolean; at: Date; expectedDueAt: string | null },
  ): Promise<'recorded' | 'already' | 'stale'> {
    return withStaff(this.db, async (tx) => {
      // A linha travada: o PATCH do prazo (que exige `results_recorded_at` nulo) espera aqui.
      const [row] = await tx
        .select({
          status: assignments.status,
          dueAt: assignments.dueAt,
          resultsRecordedAt: assignments.resultsRecordedAt,
        })
        .from(assignments)
        .where(eq(assignments.id, assignment.id))
        .for('update')
        .limit(1)
      if (!row || row.resultsRecordedAt !== null) return 'already'
      if (iso(row.dueAt) !== opts.expectedDueAt) return 'stale'
      if (results.length > 0) await insertResults(tx, assignment, results)
      const close = opts.close || row.status === 'encerrada'
      await tx
        .update(assignments)
        .set({
          resultsRecordedAt: opts.at,
          ...(close ? { closedAt: opts.at } : {}),
          resultNextAttemptAt: null,
          updatedAt: opts.at,
        })
        .where(eq(assignments.id, assignment.id))
      return 'recorded'
    })
  }

  addResultAttempt(assignmentId: string, nextAttemptAt: Date): Promise<number> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(assignments)
        .set({
          resultAttempts: sql`${assignments.resultAttempts} + 1`,
          resultNextAttemptAt: nextAttemptAt,
        })
        .where(eq(assignments.id, assignmentId))
        .returning({ attempts: assignments.resultAttempts })
      return row?.attempts ?? 0
    })
  }

  lateTargets(assignmentId: string): Promise<AssignmentResultRecord[]> {
    return withStaff(this.db, async (tx) => {
      // Ativa AGORA = alguma inscrição confirmada do mesmo perfil na mesma instituição.
      const activeNow = tx
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(
          and(
            eq(enrollments.institutionId, assignmentResults.institutionId),
            eq(enrollments.profileId, assignmentResults.profileId),
            eq(enrollments.status, 'confirmada'),
          ),
        )
      const rows = await tx
        .select()
        .from(assignmentResults)
        .where(
          and(
            eq(assignmentResults.assignmentId, assignmentId),
            exists(activeNow),
            sql`(${assignmentResults.didLessons} = false or ${assignmentResults.metObjectives} = false)`,
          ),
        )
        .orderBy(asc(assignmentResults.profileId))
      return rows.map(resultRecord)
    })
  }

  updateLate(assignmentId: string, result: AssignmentResultRecord): Promise<void> {
    return withStaff(this.db, async (tx) => {
      await tx
        .update(assignmentResults)
        .set({
          lessonsTotal: result.lessonsTotal,
          lessonsDone: result.lessonsDone,
          lessonsDoneAt: result.lessonsDoneAt ? new Date(result.lessonsDoneAt) : null,
          objectivesTotal: result.objectivesTotal,
          objectivesPassed: result.objectivesPassed,
          objectivesMetAt: result.objectivesMetAt ? new Date(result.objectivesMetAt) : null,
          quizzesTotal: result.quizzesTotal,
          quizzesPassed: result.quizzesPassed,
          quizBestScore: result.quizBestScore,
          verifications: result.verifications,
          didLessons: result.didLessons,
          metObjectives: result.metObjectives,
          updatedAt: new Date(result.updatedAt),
        })
        .where(
          and(
            eq(assignmentResults.assignmentId, assignmentId),
            eq(assignmentResults.profileId, result.profileId),
          ),
        )
    })
  }

  touch(assignmentId: string, at: Date): Promise<void> {
    return withStaff(this.db, async (tx) => {
      await tx.update(assignments).set({ updatedAt: at }).where(eq(assignments.id, assignmentId))
    })
  }

  close(assignmentId: string, at: Date): Promise<boolean> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .update(assignments)
        .set({ closedAt: at, updatedAt: at })
        .where(
          and(
            eq(assignments.id, assignmentId),
            isNotNull(assignments.resultsRecordedAt),
            isNull(assignments.closedAt),
          ),
        )
        .returning({ id: assignments.id })
      return rows.length > 0
    })
  }

  adminList(
    institutionId: string,
    now: Date,
    limit: number,
  ): Promise<InstitutionAssignmentsAdminView | null> {
    return withStaff(this.db, async (tx) => {
      const [institution] = await tx
        .select({ id: institutions.id })
        .from(institutions)
        .where(eq(institutions.id, institutionId))
        .limit(1)
      if (!institution) return null
      const scope = and(eq(assignments.institutionId, institutionId), NOT_DISCARDED)
      // A contagem por fase no SQL (a régua de `assignmentPhase`, com o agora como texto ISO: o
      // `Date` nunca vai cru no `sql`).
      const at = sql`${now.toISOString()}::timestamptz`
      const started = sql`(${assignments.startsAt} is null or ${assignments.startsAt} <= ${at})`
      const phase = (when: SQL) => sql<number>`(count(*) filter (where ${when}))::int`
      const [counted] = await tx
        .select({
          rascunho: phase(sql`${assignments.status} = 'rascunho'`),
          agendada: phase(
            sql`${assignments.status} = 'ativa' and ${assignments.startsAt} is not null and ${assignments.startsAt} > ${at}`,
          ),
          em_andamento: phase(
            sql`${assignments.status} = 'ativa' and ${started} and (${assignments.dueAt} is null or ${assignments.dueAt} > ${at})`,
          ),
          prazo_encerrado: phase(
            sql`${assignments.status} = 'ativa' and ${started} and ${assignments.dueAt} is not null and ${assignments.dueAt} <= ${at}`,
          ),
          encerrada: phase(sql`${assignments.status} = 'encerrada'`),
        })
        .from(assignments)
        .where(scope)
      const counts = emptyPhaseCounts()
      for (const key of ASSIGNMENT_PHASES) counts[key] = Number(counted?.[key] ?? 0)
      const rows = await tx
        .select({
          id: assignments.id,
          kind: assignments.kind,
          status: assignments.status,
          lessonSetTitle: assignments.lessonSetTitle,
          startsAt: assignments.startsAt,
          dueAt: assignments.dueAt,
          resultsRecordedAt: assignments.resultsRecordedAt,
          createdByRole: assignments.createdByRole,
          draftProfileIds: assignments.draftProfileIds,
        })
        .from(assignments)
        .where(scope)
        .orderBy(desc(assignments.createdAt), desc(assignments.id))
        .limit(limit)
      const passedIds = rows.filter((row) => row.status !== 'rascunho').map((row) => row.id)
      const recipientCounts =
        passedIds.length === 0
          ? []
          : await tx
              .select({
                assignmentId: assignmentRecipients.assignmentId,
                n: sql<number>`count(*)::int`,
              })
              .from(assignmentRecipients)
              .where(inArray(assignmentRecipients.assignmentId, passedIds))
              .groupBy(assignmentRecipients.assignmentId)
      const countById = new Map(recipientCounts.map((r) => [r.assignmentId, r.n]))
      return {
        counts,
        items: rows.map((row) => ({
          id: row.id,
          kind: row.kind,
          lessonSetTitle: row.lessonSetTitle,
          recipients:
            row.status === 'rascunho' ? row.draftProfileIds.length : (countById.get(row.id) ?? 0),
          phase: assignmentPhase(
            { status: row.status, startsAt: iso(row.startsAt), dueAt: iso(row.dueAt) },
            now,
          ),
          startsAt: iso(row.startsAt),
          dueAt: iso(row.dueAt),
          resultsRecordedAt: iso(row.resultsRecordedAt),
          createdByRole: row.createdByRole,
        })),
      }
    })
  }
}
