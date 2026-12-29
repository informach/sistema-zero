import {
  type AssignmentStatus,
  SCHOOL_ENROLLMENT_OPEN_STATUSES,
  type SchoolEnrollmentStatus,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import {
  type AnyColumn,
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  or,
  type SQL,
  sql,
} from 'drizzle-orm'
import type { PgUpdateSetSource } from 'drizzle-orm/pg-core'
import type {
  SchoolClassRecord,
  SchoolMemberRef,
  SchoolRowLock,
  SchoolRun,
  SchoolStaffPerson,
  SchoolYearRecord,
} from '../../../domain/school'
import type {
  ActivityInstructionRecord,
  ActivityListFilter,
  ActivityMessageRecord,
  ActivityPage,
  ActivityStudentRecord,
  ActivityThreadRecord,
  ClassSessionPatch,
  ClassSessionRecord,
  ClassSessionStatusRecord,
  ClassStudentRef,
  FamilySchoolRecord,
  FamilyThreadRecord,
  LearnerHomeActivityRecord,
  MessagePage,
  MessageReader,
  NewActivityMessage,
  NewActivityStudent,
  NewClassSession,
  NewSchoolActivity,
  ReceivedActivityRecord,
  SchoolActivitiesSystemRepository,
  SchoolActivitiesTenantRepository,
  SchoolActivitiesTx,
  SchoolActivityPatch,
  SchoolActivityRecord,
  StudentPage,
} from '../../../domain/school-activities'
import type { Database } from './db'
import {
  readSchoolPedagogicalContents,
  readSchoolPedagogicalIndicators,
} from './pedagogical-indicators'
import {
  assignmentInstructions,
  assignmentMessages,
  assignmentPedagogicalObservations,
  assignmentPedagogicalPlans,
  assignmentStudents,
  assignments,
  assignmentThreads,
  classEnrollments,
  classes,
  classSessions,
  classTeachers,
  institutions,
  invitations,
  learnerRegistrations,
} from './schema'
import { DrizzleSchoolTx, withConflicts } from './school.repository'
import { type Transaction, withInstitution, withStaff } from './tenant'

// Sistema Zero Escola, lote E4 (04/12/2026): a atividade da turma (a linha de `assignments` com
// `class_id`), quem recebe, as versões da instrução, os recados e a aula em sala. Duas portas: o
// espaço da escola (`withInstitution`, a política filtra) e o sistema (`withStaff`: a rota interna do
// Members filtra pela escola e pela turma; a família, pelo perfil já conferido no auth).

/** O instante com os microssegundos, em UTC (o cursor; o `Date` do JavaScript arredonda para ms). */
function exactInstant(column: AnyColumn) {
  return sql<string>`to_char(${column} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`
}

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null
}

/** Só a atividade da turma: a tarefa antiga (lote 18, sem turma) nunca aparece aqui. */
const CLASS_ACTIVITY = isNotNull(assignments.classId)

const activityColumns = {
  row: assignments,
  className: classes.name,
  grade: classes.grade,
  instructionBody: assignmentInstructions.body,
  instructionAt: assignmentInstructions.createdAt,
  cursorAt: exactInstant(assignments.createdAt),
}

type ActivityRow = {
  row: typeof assignments.$inferSelect
  className: string
  grade: SchoolActivityRecord['grade']
  instructionBody: string | null
  instructionAt: Date | null
  cursorAt: string
}

function required<T>(value: T | null, column: string): T {
  if (value === null) throw new Error(`Atividade da turma sem ${column} (assignments_class_check).`)
  return value
}

function activityRecord(input: ActivityRow): SchoolActivityRecord {
  const row = input.row
  return {
    id: row.id,
    institutionId: row.institutionId,
    classId: required(row.classId, 'class_id'),
    className: input.className,
    grade: input.grade,
    status: row.status,
    endedReason: row.endedReason,
    requestId: row.requestId,
    createdBy: row.createdBy,
    createdByName: row.createdByName,
    createdByRole: row.createdByRole,
    content: {
      kind: required(row.contentKind, 'content_kind'),
      id: required(row.contentRefId, 'content_ref_id'),
      revisionId: required(row.contentRevisionId, 'content_revision_id'),
      title: required(row.contentTitle, 'content_title'),
      parentId: required(row.contentParentId, 'content_parent_id'),
      parentTitle: required(row.contentParentTitle, 'content_parent_title'),
      number: row.contentNumber,
    },
    audience: required(row.audience, 'audience'),
    draftEnrollmentIds: [...row.draftEnrollmentIds],
    instructionVersion: row.instructionVersion,
    instruction:
      row.instructionVersion > 0 && input.instructionBody !== null && input.instructionAt
        ? {
            version: row.instructionVersion,
            text: input.instructionBody,
            createdAt: input.instructionAt.toISOString(),
          }
        : null,
    dueAt: iso(row.dueAt),
    mayContinueAtHome: row.mayContinueAtHome,
    passedAt: iso(row.passedAt),
    endedAt: iso(row.endedAt),
    endedBy: row.endedBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    cursorAt: input.cursorAt,
  }
}

/** A atividade com a turma e a instrução de agora (a versão guardada na própria linha). */
function activitySelect(tx: Transaction) {
  return tx
    .select(activityColumns)
    .from(assignments)
    .innerJoin(classes, eq(classes.id, assignments.classId))
    .leftJoin(
      assignmentInstructions,
      and(
        eq(assignmentInstructions.assignmentId, assignments.id),
        eq(assignmentInstructions.version, assignments.instructionVersion),
      ),
    )
}

type SessionRow = typeof classSessions.$inferSelect

function sessionRecord(row: SessionRow): ClassSessionRecord {
  return {
    id: row.id,
    classId: row.classId,
    assignmentId: row.assignmentId,
    openedBy: row.openedBy,
    openedAt: row.openedAt.toISOString(),
    closesAt: row.closesAt.toISOString(),
    closedAt: iso(row.closedAt),
    closedBy: row.closedBy,
    zappyWindow: row.zappyWindow,
    updatedAt: row.updatedAt.toISOString(),
  }
}

const messageColumns = {
  row: assignmentMessages,
  cursorAt: exactInstant(assignmentMessages.createdAt),
}

function messageRecord(input: {
  row: typeof assignmentMessages.$inferSelect
  cursorAt: string
}): ActivityMessageRecord {
  const row = input.row
  return {
    id: row.id,
    threadId: row.threadId,
    authorKind: row.authorKind,
    kind: row.kind,
    authorUserId: row.authorUserId,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    readByStudentAt: iso(row.readByStudentAt),
    readByTeacherAt: iso(row.readByTeacherAt),
    cursorAt: input.cursorAt,
  }
}

const studentRefColumns = {
  enrollmentId: classEnrollments.id,
  classId: classEnrollments.classId,
  name: learnerRegistrations.fullName,
  profileId: classEnrollments.profileId,
  status: classEnrollments.status,
  activatedAt: classEnrollments.activatedAt,
}

function studentRef(row: {
  enrollmentId: string
  classId: string
  name: string
  profileId: string | null
  status: SchoolEnrollmentStatus
  activatedAt: Date | null
}): ClassStudentRef {
  return { ...row, activatedAt: iso(row.activatedAt) }
}

function threadRecord(row: typeof assignmentThreads.$inferSelect): ActivityThreadRecord {
  return {
    id: row.id,
    assignmentId: row.assignmentId,
    classEnrollmentId: row.classEnrollmentId,
    createdAt: row.createdAt.toISOString(),
  }
}

/** Quem não é o autor do recado: a professora lê os do aluno; o aluno, os da professora. */
function otherSide(reader: MessageReader) {
  return reader === 'professor'
    ? {
        author: 'aluno' as const,
        column: assignmentMessages.readByTeacherAt,
      }
    : {
        author: 'professor' as const,
        column: assignmentMessages.readByStudentAt,
      }
}

/**
 * O que o espaço da escola lê e grava numa transação de `withInstitution`. ⚠️ Sem filtro por
 * `institution_id`: quem filtra é a política de linha. A pessoa, a turma e o perfil são filtros de
 * AUTORIZAÇÃO. O que já existia na escola (a escola, a turma, o contrato, as pessoas) vem do
 * `DrizzleSchoolTx`, na mesma transação.
 */
export class DrizzleSchoolActivitiesTx implements SchoolActivitiesTx {
  readonly school: DrizzleSchoolTx

  constructor(
    private readonly tx: Transaction,
    private readonly institutionId: string,
  ) {
    this.school = new DrizzleSchoolTx(tx, institutionId)
  }

  institution() {
    return this.school.institution()
  }

  findClass(classId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord | null> {
    return this.school.findClass(classId, lock)
  }

  findYear(yearId: string): Promise<SchoolYearRecord | null> {
    return this.school.findYear(yearId)
  }

  contractInForce() {
    return this.school.contractInForce()
  }

  staffPeople(userIds: readonly string[]): Promise<SchoolStaffPerson[]> {
    return this.school.staffPeople(userIds)
  }

  async teacherClassIds(userId: string): Promise<string[]> {
    const rows = await this.tx
      .select({ classId: classTeachers.classId })
      .from(classTeachers)
      .where(eq(classTeachers.userId, userId))
    return rows.map((row) => row.classId)
  }

  async classStudents(
    classId: string,
    statuses: readonly SchoolEnrollmentStatus[],
  ): Promise<ClassStudentRef[]> {
    if (!statuses.length) return []
    const rows = await this.tx
      .select(studentRefColumns)
      .from(classEnrollments)
      .innerJoin(learnerRegistrations, eq(learnerRegistrations.id, classEnrollments.registrationId))
      .where(
        and(eq(classEnrollments.classId, classId), inArray(classEnrollments.status, [...statuses])),
      )
      .orderBy(asc(learnerRegistrations.fullName), asc(classEnrollments.id))
    return rows.map(studentRef)
  }

  async enrollmentsByIds(ids: readonly string[]): Promise<ClassStudentRef[]> {
    if (!ids.length) return []
    const rows = await this.tx
      .select(studentRefColumns)
      .from(classEnrollments)
      .innerJoin(learnerRegistrations, eq(learnerRegistrations.id, classEnrollments.registrationId))
      .where(inArray(classEnrollments.id, [...ids]))
      .orderBy(asc(learnerRegistrations.fullName), asc(classEnrollments.id))
    return rows.map(studentRef)
  }

  async enrollmentsOfProfile(profileId: string): Promise<ClassStudentRef[]> {
    const rows = await this.tx
      .select(studentRefColumns)
      .from(classEnrollments)
      .innerJoin(learnerRegistrations, eq(learnerRegistrations.id, classEnrollments.registrationId))
      .where(
        and(
          eq(classEnrollments.profileId, profileId),
          inArray(classEnrollments.status, [...SCHOOL_ENROLLMENT_OPEN_STATUSES]),
        ),
      )
      .orderBy(asc(classEnrollments.createdAt), asc(classEnrollments.id))
    return rows.map(studentRef)
  }

  async findActivity(id: string, lock?: SchoolRowLock): Promise<SchoolActivityRecord | null> {
    // A trava só na linha da atividade (o `for update` numa junção travaria a turma junto).
    if (lock) {
      const [locked] = await this.tx
        .select({ id: assignments.id })
        .from(assignments)
        .where(and(eq(assignments.id, id), CLASS_ACTIVITY))
        .for(lock)
        .limit(1)
      if (!locked) return null
    }
    const [row] = await activitySelect(this.tx)
      .where(and(eq(assignments.id, id), CLASS_ACTIVITY))
      .limit(1)
    return row ? activityRecord(row) : null
  }

  async findActivityByRequest(requestId: string): Promise<SchoolActivityRecord | null> {
    const [row] = await activitySelect(this.tx)
      .where(and(eq(assignments.requestId, requestId), CLASS_ACTIVITY))
      .limit(1)
    return row ? activityRecord(row) : null
  }

  async listActivities(
    filter: ActivityListFilter,
    page: ActivityPage,
  ): Promise<SchoolActivityRecord[]> {
    if (filter.classIds !== null && filter.classIds.length === 0) return []
    const state =
      filter.state === 'rascunhos'
        ? eq(assignments.status, 'rascunho')
        : filter.state === 'encerradas'
          ? and(eq(assignments.status, 'encerrada'), eq(assignments.endedReason, 'encerrada'))
          : eq(assignments.status, 'ativa')
    const rows = await activitySelect(this.tx)
      .where(
        and(
          CLASS_ACTIVITY,
          state,
          filter.classIds === null ? undefined : inArray(assignments.classId, [...filter.classIds]),
          filter.classId ? eq(assignments.classId, filter.classId) : undefined,
          page.after
            ? sql`(${assignments.createdAt}, ${assignments.id}) < (${page.after.createdAt}::timestamptz, ${page.after.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(desc(assignments.createdAt), desc(assignments.id))
      .limit(page.limit)
    return rows.map(activityRecord)
  }

  async receivedActivities(
    enrollmentIds: readonly string[],
    limit: number,
  ): Promise<ReceivedActivityRecord[]> {
    if (!enrollmentIds.length) return []
    // A junção com quem recebeu filtra ANTES do teto: as abertas da turma que o aluno não recebeu
    // nunca ocupam o lugar das que ele recebeu.
    const rows = await this.tx
      .select({ ...activityColumns, enrollmentId: assignmentStudents.classEnrollmentId })
      .from(assignments)
      .innerJoin(classes, eq(classes.id, assignments.classId))
      .innerJoin(
        assignmentStudents,
        and(
          eq(assignmentStudents.assignmentId, assignments.id),
          inArray(assignmentStudents.classEnrollmentId, [...enrollmentIds]),
        ),
      )
      .leftJoin(
        assignmentInstructions,
        and(
          eq(assignmentInstructions.assignmentId, assignments.id),
          eq(assignmentInstructions.version, assignments.instructionVersion),
        ),
      )
      .where(and(CLASS_ACTIVITY, eq(assignments.status, 'ativa')))
      .orderBy(desc(assignments.createdAt), desc(assignments.id))
      .limit(limit)
    return rows.map(({ enrollmentId, ...row }) => ({ activity: activityRecord(row), enrollmentId }))
  }

  async receivedLessonActivity(
    enrollmentIds: readonly string[],
    lessonId: string,
  ): Promise<string | null> {
    if (!enrollmentIds.length) return null
    // Quem filtra a escola é a política de linha; o perfil (as matrículas) é filtro de autorização.
    const [row] = await this.tx
      .select({ id: assignments.id })
      .from(assignments)
      .innerJoin(
        assignmentStudents,
        and(
          eq(assignmentStudents.assignmentId, assignments.id),
          inArray(assignmentStudents.classEnrollmentId, [...enrollmentIds]),
        ),
      )
      .where(
        and(
          CLASS_ACTIVITY,
          eq(assignments.status, 'ativa'),
          eq(assignments.contentKind, 'jornada_aula'),
          eq(assignments.contentRefId, lessonId),
        ),
      )
      .orderBy(desc(assignments.createdAt), desc(assignments.id))
      .limit(1)
    return row?.id ?? null
  }

  async createActivity(input: NewSchoolActivity): Promise<SchoolActivityRecord> {
    const [row] = await this.tx
      .insert(assignments)
      .values({
        institutionId: this.institutionId,
        kind: 'tarefa',
        status: 'rascunho',
        requestId: input.requestId,
        createdBy: input.createdBy,
        createdByName: input.createdByName,
        createdByRole: input.createdByRole,
        classId: input.classId,
        contentKind: input.content.kind,
        contentRefId: input.content.id,
        contentRevisionId: input.content.revisionId,
        contentTitle: input.content.title,
        contentParentId: input.content.parentId,
        contentParentTitle: input.content.parentTitle,
        contentNumber: input.content.number,
        audience: input.audience,
        draftEnrollmentIds: input.draftEnrollmentIds,
        dueAt: input.dueAt,
        mayContinueAtHome: input.mayContinueAtHome,
        createdAt: input.now,
        updatedAt: input.now,
      })
      .returning({ id: assignments.id })
    const created = row ? await this.findActivity(row.id) : null
    if (!created) throw new Error('Atividade não gravada')
    return created
  }

  async updateActivity(
    id: string,
    expected: readonly AssignmentStatus[],
    patch: SchoolActivityPatch,
  ): Promise<SchoolActivityRecord | null> {
    const set: PgUpdateSetSource<typeof assignments> = { updatedAt: sql`now()` }
    if (patch.content) {
      set.contentKind = patch.content.kind
      set.contentRefId = patch.content.id
      set.contentRevisionId = patch.content.revisionId
      set.contentTitle = patch.content.title
      set.contentParentId = patch.content.parentId
      set.contentParentTitle = patch.content.parentTitle
      set.contentNumber = patch.content.number
    }
    if (patch.audience !== undefined) set.audience = patch.audience
    if (patch.draftEnrollmentIds !== undefined) set.draftEnrollmentIds = patch.draftEnrollmentIds
    if (patch.dueAt !== undefined) set.dueAt = patch.dueAt
    if (patch.mayContinueAtHome !== undefined) set.mayContinueAtHome = patch.mayContinueAtHome
    if (patch.open) {
      set.status = 'ativa'
      set.passedAt = patch.open.at
      set.startsAt = patch.open.at
      set.draftEnrollmentIds = []
      set.updatedAt = patch.open.at
    }
    if (patch.end) {
      set.status = 'encerrada'
      set.endedReason = patch.end.reason
      set.endedAt = patch.end.at
      set.endedBy = patch.end.by
      set.draftEnrollmentIds = []
      set.updatedAt = patch.end.at
    }
    const rows = await this.tx
      .update(assignments)
      .set(set)
      .where(
        and(eq(assignments.id, id), CLASS_ACTIVITY, inArray(assignments.status, [...expected])),
      )
      .returning({ id: assignments.id })
    return rows.length ? this.findActivity(id) : null
  }

  async addInstruction(
    activityId: string,
    body: string,
    createdBy: string,
    at: Date,
  ): Promise<number> {
    // A versão nova sai da própria linha (travada pelo UPDATE até o fim da transação).
    const [row] = await this.tx
      .update(assignments)
      .set({ instructionVersion: sql`${assignments.instructionVersion} + 1`, updatedAt: at })
      .where(and(eq(assignments.id, activityId), CLASS_ACTIVITY))
      .returning({ version: assignments.instructionVersion })
    if (!row) throw new Error('Atividade não achada para a instrução')
    await this.tx.insert(assignmentInstructions).values({
      assignmentId: activityId,
      institutionId: this.institutionId,
      version: row.version,
      body,
      createdBy,
      createdAt: at,
    })
    return row.version
  }

  pedagogicalIndicatorContents(
    classId: string,
    query: import('@sistemazero/core/pedagogical-indicators').PedagogicalContentQuery,
  ) {
    return readSchoolPedagogicalContents(this.tx, this.institutionId, classId, query)
  }
  pedagogicalIndicators(
    classId: string,
    filters: import('@sistemazero/core/pedagogical-indicators').PedagogicalIndicatorFilters,
  ) {
    return readSchoolPedagogicalIndicators(this.tx, this.institutionId, classId, filters)
  }
  async pedagogicalObservations(activityId: string, enrollmentId: string) {
    const rows = await this.tx
      .select({ record: assignmentPedagogicalObservations.record })
      .from(assignmentPedagogicalObservations)
      .where(
        and(
          eq(assignmentPedagogicalObservations.assignmentId, activityId),
          eq(assignmentPedagogicalObservations.classEnrollmentId, enrollmentId),
        ),
      )
      .orderBy(
        desc(assignmentPedagogicalObservations.revision),
        desc(assignmentPedagogicalObservations.id),
      )
    return rows.map((r) => r.record)
  }
  async addPedagogicalObservation(
    activityId: string,
    enrollmentId: string,
    record: import('@sistemazero/core/pedagogical-observations').PedagogicalObservationRevision,
  ) {
    await this.tx.insert(assignmentPedagogicalObservations).values({
      id: record.id,
      revision: record.revision,
      assignmentId: activityId,
      classEnrollmentId: enrollmentId,
      institutionId: this.institutionId,
      record,
    })
  }
  async pedagogicalPlans(activityId: string) {
    const rows = await this.tx
      .select()
      .from(assignmentPedagogicalPlans)
      .where(eq(assignmentPedagogicalPlans.assignmentId, activityId))
      .orderBy(desc(assignmentPedagogicalPlans.revision))
      .limit(20)
    return rows.map(({ revision, plan, instructionVersion, createdBy, createdAt }) => ({
      revision,
      plan,
      instructionVersion,
      createdBy,
      createdAt: createdAt.toISOString(),
    }))
  }

  async addPedagogicalPlan(
    activityId: string,
    row: import('@sistemazero/core/pedagogical-planning').GuidePlanningRevision,
  ) {
    await this.tx.insert(assignmentPedagogicalPlans).values({
      ...row,
      assignmentId: activityId,
      institutionId: this.institutionId,
      createdAt: new Date(row.createdAt),
    })
  }

  async instructions(activityId: string): Promise<ActivityInstructionRecord[]> {
    const rows = await this.tx
      .select()
      .from(assignmentInstructions)
      .where(eq(assignmentInstructions.assignmentId, activityId))
      .orderBy(desc(assignmentInstructions.version))
    return rows.map((row) => ({
      version: row.version,
      body: row.body,
      createdBy: row.createdBy,
      createdAt: row.createdAt.toISOString(),
    }))
  }

  private studentsQuery(where: SQL | undefined) {
    return this.tx
      .select({
        id: assignmentStudents.id,
        classEnrollmentId: assignmentStudents.classEnrollmentId,
        name: learnerRegistrations.fullName,
        profileId: classEnrollments.profileId,
        enrollmentStatus: classEnrollments.status,
        contentRevisionId: assignmentStudents.contentRevisionId,
        instructionVersion: assignmentStudents.instructionVersion,
        seenInstructionVersion: assignmentStudents.seenInstructionVersion,
        firstOpenedAt: assignmentStudents.firstOpenedAt,
        lateJoin: assignmentStudents.lateJoin,
        createdAt: assignmentStudents.createdAt,
      })
      .from(assignmentStudents)
      .innerJoin(classEnrollments, eq(classEnrollments.id, assignmentStudents.classEnrollmentId))
      .innerJoin(learnerRegistrations, eq(learnerRegistrations.id, classEnrollments.registrationId))
      .where(where)
  }

  async activityStudents(activityId: string, page?: StudentPage): Promise<ActivityStudentRecord[]> {
    const base = and(
      eq(assignmentStudents.assignmentId, activityId),
      page?.after
        ? sql`(${learnerRegistrations.fullName}, ${assignmentStudents.classEnrollmentId}) > (${page.after.name}, ${page.after.id}::uuid)`
        : undefined,
    )
    const query = this.studentsQuery(base).orderBy(
      asc(learnerRegistrations.fullName),
      asc(assignmentStudents.classEnrollmentId),
    )
    const rows = await (page ? query.limit(page.limit) : query)
    return rows.map((row) => ({
      ...row,
      firstOpenedAt: iso(row.firstOpenedAt),
      createdAt: row.createdAt.toISOString(),
    }))
  }

  async activityStudent(
    activityId: string,
    enrollmentId: string,
  ): Promise<ActivityStudentRecord | null> {
    const [row] = await this.studentsQuery(
      and(
        eq(assignmentStudents.assignmentId, activityId),
        eq(assignmentStudents.classEnrollmentId, enrollmentId),
      ),
    ).limit(1)
    return row
      ? { ...row, firstOpenedAt: iso(row.firstOpenedAt), createdAt: row.createdAt.toISOString() }
      : null
  }

  async studentCounts(activityIds: readonly string[]): Promise<Map<string, number>> {
    if (!activityIds.length) return new Map()
    const rows = await this.tx
      .select({ id: assignmentStudents.assignmentId, n: sql<number>`count(*)::int` })
      .from(assignmentStudents)
      .where(inArray(assignmentStudents.assignmentId, [...activityIds]))
      .groupBy(assignmentStudents.assignmentId)
    return new Map(rows.map((row) => [row.id, Number(row.n)]))
  }

  async addStudents(activityId: string, rows: readonly NewActivityStudent[]): Promise<number> {
    if (!rows.length) return 0
    const inserted = await this.tx
      .insert(assignmentStudents)
      .values(
        rows.map((row) => ({
          assignmentId: activityId,
          institutionId: this.institutionId,
          classEnrollmentId: row.classEnrollmentId,
          contentRevisionId: row.contentRevisionId,
          instructionVersion: row.instructionVersion,
          lateJoin: row.lateJoin,
          addedBy: row.addedBy,
        })),
      )
      // Quem já recebeu fica como está (a primeira versão vale).
      .onConflictDoNothing({
        target: [assignmentStudents.assignmentId, assignmentStudents.classEnrollmentId],
      })
      .returning({ id: assignmentStudents.id })
    return inserted.length
  }

  async markOpened(activityId: string, enrollmentId: string, version: number, at: Date) {
    await this.tx
      .update(assignmentStudents)
      .set({
        seenInstructionVersion: version,
        firstOpenedAt: sql`coalesce(${assignmentStudents.firstOpenedAt}, ${at.toISOString()}::timestamptz)`,
      })
      .where(
        and(
          eq(assignmentStudents.assignmentId, activityId),
          eq(assignmentStudents.classEnrollmentId, enrollmentId),
        ),
      )
  }

  async threadOf(activityId: string, enrollmentId: string): Promise<ActivityThreadRecord | null> {
    const [row] = await this.tx
      .select()
      .from(assignmentThreads)
      .where(
        and(
          eq(assignmentThreads.assignmentId, activityId),
          eq(assignmentThreads.classEnrollmentId, enrollmentId),
        ),
      )
      .limit(1)
    return row ? threadRecord(row) : null
  }

  async ensureThread(activityId: string, enrollmentId: string): Promise<ActivityThreadRecord> {
    const [created] = await this.tx
      .insert(assignmentThreads)
      .values({
        institutionId: this.institutionId,
        assignmentId: activityId,
        classEnrollmentId: enrollmentId,
      })
      // Duas mensagens ao mesmo tempo: a outra criou; a mesma conversa serve.
      .onConflictDoNothing({
        target: [assignmentThreads.assignmentId, assignmentThreads.classEnrollmentId],
      })
      .returning()
    if (created) return threadRecord(created)
    const found = await this.threadOf(activityId, enrollmentId)
    if (!found) throw new Error('Conversa não gravada')
    return found
  }

  async messages(threadId: string, page: MessagePage): Promise<ActivityMessageRecord[]> {
    const rows = await this.tx
      .select(messageColumns)
      .from(assignmentMessages)
      .where(
        and(
          eq(assignmentMessages.threadId, threadId),
          page.before
            ? sql`(${assignmentMessages.createdAt}, ${assignmentMessages.id}) < (${page.before.createdAt}::timestamptz, ${page.before.id}::uuid)`
            : undefined,
        ),
      )
      .orderBy(desc(assignmentMessages.createdAt), desc(assignmentMessages.id))
      .limit(page.limit)
    return rows.map(messageRecord)
  }

  async addMessage(input: NewActivityMessage): Promise<ActivityMessageRecord> {
    const [row] = await this.tx
      .insert(assignmentMessages)
      .values({
        institutionId: this.institutionId,
        threadId: input.threadId,
        authorKind: input.authorKind,
        kind: input.kind ?? 'recado',
        authorUserId: input.authorUserId,
        body: input.body,
        createdAt: input.at,
      })
      .returning({ id: assignmentMessages.id })
    const [saved] = row
      ? await this.tx
          .select(messageColumns)
          .from(assignmentMessages)
          .where(eq(assignmentMessages.id, row.id))
          .limit(1)
      : []
    if (!saved) throw new Error('Recado não gravado')
    return messageRecord(saved)
  }

  async openHelpCall(threadId: string): Promise<ActivityMessageRecord | null> {
    const [row] = await this.tx
      .select(messageColumns)
      .from(assignmentMessages)
      .where(
        and(
          eq(assignmentMessages.threadId, threadId),
          eq(assignmentMessages.authorKind, 'aluno'),
          eq(assignmentMessages.kind, 'ajuda'),
          isNull(assignmentMessages.readByTeacherAt),
        ),
      )
      .orderBy(desc(assignmentMessages.createdAt), desc(assignmentMessages.id))
      .limit(1)
    return row ? messageRecord(row) : null
  }

  async addHelpCall(
    input: Omit<NewActivityMessage, 'authorKind' | 'kind'>,
  ): Promise<{ message: ActivityMessageRecord; created: boolean }> {
    const [row] = await this.tx
      .insert(assignmentMessages)
      .values({
        institutionId: this.institutionId,
        threadId: input.threadId,
        authorKind: 'aluno',
        kind: 'ajuda',
        authorUserId: input.authorUserId,
        body: input.body,
        createdAt: input.at,
      })
      // O único parcial do chamado aberto: o segundo toque cai aqui e lê o que venceu.
      .onConflictDoNothing()
      .returning({ id: assignmentMessages.id })
    if (row) {
      const [saved] = await this.tx
        .select(messageColumns)
        .from(assignmentMessages)
        .where(eq(assignmentMessages.id, row.id))
        .limit(1)
      if (!saved) throw new Error('Chamado não gravado')
      return { message: messageRecord(saved), created: true }
    }
    const open = await this.openHelpCall(input.threadId)
    if (!open) throw new Error('Chamado não gravado')
    return { message: open, created: false }
  }

  async markRead(threadId: string, reader: MessageReader, at: Date): Promise<number> {
    const side = otherSide(reader)
    const set = reader === 'professor' ? { readByTeacherAt: at } : { readByStudentAt: at }
    const rows = await this.tx
      .update(assignmentMessages)
      .set(set)
      .where(
        and(
          eq(assignmentMessages.threadId, threadId),
          eq(assignmentMessages.authorKind, side.author),
          isNull(side.column),
        ),
      )
      .returning({ id: assignmentMessages.id })
    return rows.length
  }

  async unread(
    activityIds: readonly string[],
    reader: MessageReader,
  ): Promise<Map<string, Map<string, number>>> {
    const out = new Map<string, Map<string, number>>()
    if (!activityIds.length) return out
    const side = otherSide(reader)
    const rows = await this.tx
      .select({
        activityId: assignmentThreads.assignmentId,
        enrollmentId: assignmentThreads.classEnrollmentId,
        n: sql<number>`count(*)::int`,
      })
      .from(assignmentMessages)
      .innerJoin(assignmentThreads, eq(assignmentThreads.id, assignmentMessages.threadId))
      .where(
        and(
          inArray(assignmentThreads.assignmentId, [...activityIds]),
          eq(assignmentMessages.authorKind, side.author),
          isNull(side.column),
        ),
      )
      .groupBy(assignmentThreads.assignmentId, assignmentThreads.classEnrollmentId)
    for (const row of rows) {
      const byStudent = out.get(row.activityId) ?? new Map<string, number>()
      byStudent.set(row.enrollmentId, Number(row.n))
      out.set(row.activityId, byStudent)
    }
    return out
  }

  async unreadActivities(
    classIds: readonly string[],
    limit: number,
  ): Promise<{ activity: SchoolActivityRecord; unread: number; helpCalls: number }[]> {
    if (!classIds.length) return []
    // As contas primeiro (o teto vale nas atividades com recado sem ler), depois a vista de cada uma.
    // Lote K: o chamado do tablet (`ajuda`) é um recado do aluno sem ler; conta nos dois números.
    const counts = await this.tx
      .select({
        id: assignments.id,
        n: sql<number>`count(*)::int`,
        help: sql<number>`(count(*) filter (where ${assignmentMessages.kind} = 'ajuda'))::int`,
      })
      .from(assignmentMessages)
      .innerJoin(assignmentThreads, eq(assignmentThreads.id, assignmentMessages.threadId))
      .innerJoin(assignments, eq(assignments.id, assignmentThreads.assignmentId))
      .where(
        and(
          CLASS_ACTIVITY,
          inArray(assignments.classId, [...classIds]),
          or(
            eq(assignments.status, 'ativa'),
            and(eq(assignments.status, 'encerrada'), eq(assignments.endedReason, 'encerrada')),
          ),
          eq(assignmentMessages.authorKind, 'aluno'),
          isNull(assignmentMessages.readByTeacherAt),
        ),
      )
      .groupBy(assignments.id, assignments.createdAt)
      .orderBy(desc(assignments.createdAt), desc(assignments.id))
      .limit(limit)
    if (!counts.length) return []
    const unread = new Map(counts.map((row) => [row.id, Number(row.n)]))
    const help = new Map(counts.map((row) => [row.id, Number(row.help)]))
    const rows = await activitySelect(this.tx)
      .where(and(CLASS_ACTIVITY, inArray(assignments.id, [...unread.keys()])))
      .orderBy(desc(assignments.createdAt), desc(assignments.id))
    return rows.map((row) => ({
      activity: activityRecord(row),
      unread: unread.get(row.row.id) ?? 0,
      helpCalls: help.get(row.row.id) ?? 0,
    }))
  }

  async openSessionOf(classId: string, lock?: SchoolRowLock): Promise<ClassSessionRecord | null> {
    const query = this.tx
      .select()
      .from(classSessions)
      .where(and(eq(classSessions.classId, classId), isNull(classSessions.closedAt)))
      .limit(1)
    const [row] = await (lock ? query.for(lock) : query)
    return row ? sessionRecord(row) : null
  }

  async findSession(id: string, lock?: SchoolRowLock): Promise<ClassSessionRecord | null> {
    const query = this.tx.select().from(classSessions).where(eq(classSessions.id, id)).limit(1)
    const [row] = await (lock ? query.for(lock) : query)
    return row ? sessionRecord(row) : null
  }

  async createSession(input: NewClassSession): Promise<ClassSessionRecord> {
    const [row] = await this.tx
      .insert(classSessions)
      .values({
        institutionId: this.institutionId,
        classId: input.classId,
        assignmentId: input.assignmentId,
        openedBy: input.openedBy,
        openedAt: input.openedAt,
        closesAt: input.closesAt,
        zappyWindow: input.zappyWindow,
        updatedAt: input.openedAt,
      })
      .returning()
    if (!row) throw new Error('Aula em sala não gravada')
    return sessionRecord(row)
  }

  async updateSession(id: string, patch: ClassSessionPatch): Promise<ClassSessionRecord | null> {
    const set: PgUpdateSetSource<typeof classSessions> = { updatedAt: sql`now()` }
    if (patch.zappyWindow !== undefined) set.zappyWindow = patch.zappyWindow
    if (patch.closed) {
      if (patch.closed === 'at_scheduled_end') {
        set.closedAt = sql`${classSessions.closesAt}`
        set.closedBy = null
      } else {
        set.closedAt = patch.closed.at
        set.closedBy = patch.closed.by
      }
      // A janela do Zappy desliga no fim da aula (o CHECK confere).
      set.zappyWindow = false
    }
    const [row] = await this.tx
      .update(classSessions)
      .set(set)
      .where(and(eq(classSessions.id, id), isNull(classSessions.closedAt)))
      .returning()
    return row ? sessionRecord(row) : null
  }
}

/** A porta do espaço de UMA escola para a atividade: cada `run` é uma transação. */
export class DrizzleSchoolActivitiesTenantRepository implements SchoolActivitiesTenantRepository {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  run<T>(
    member: SchoolMemberRef | null,
    work: (tx: SchoolActivitiesTx, role: SchoolStaffRole | null) => Promise<T>,
  ): Promise<SchoolRun<T>> {
    return withConflicts(() =>
      withInstitution(this.db, this.institutionId, async (tx): Promise<SchoolRun<T>> => {
        const reads = new DrizzleSchoolActivitiesTx(tx, this.institutionId)
        if (!member) return { ok: true, value: await work(reads, null) }
        // O convite aceito NA MESMA transação (tirar da equipe vale na hora), como no E2.
        const role = await reads.school.acceptedRole(member.userId, member.roles)
        if (!role) return { ok: false }
        return { ok: true, value: await work(reads, role) }
      }),
    )
  }
}

/** Fábrica do espaço de cada escola para a atividade (uma instância por pedido). */
export function schoolActivitiesTenantFactory(db: Database) {
  return (institutionId: string): SchoolActivitiesTenantRepository =>
    new DrizzleSchoolActivitiesTenantRepository(db, institutionId)
}

/**
 * A porta do SISTEMA (`withStaff`). ⚠️ Toda consulta filtra pela escola e pela turma pedidas, ou pelo
 * perfil que o auth já conferiu: é a autorização (o papel da equipe vê todas as escolas).
 */
export class DrizzleSchoolActivitiesSystemRepository implements SchoolActivitiesSystemRepository {
  constructor(private readonly db: Database) {}

  classSessionStatus(
    institutionId: string,
    ref: { classId: string } | { profileId: string },
  ): Promise<ClassSessionStatusRecord | null> {
    return withStaff(this.db, async (tx) => {
      const classColumns = {
        id: classes.id,
        grade: classes.grade,
        ageBand: classes.ageBand,
        zappyRule: classes.zappyRule,
      }
      const [found] =
        'classId' in ref
          ? await tx
              .select(classColumns)
              .from(classes)
              .where(and(eq(classes.institutionId, institutionId), eq(classes.id, ref.classId)))
              .limit(1)
          : await tx
              .select(classColumns)
              .from(classEnrollments)
              .innerJoin(classes, eq(classes.id, classEnrollments.classId))
              .where(
                and(
                  eq(classEnrollments.institutionId, institutionId),
                  eq(classEnrollments.profileId, ref.profileId),
                  eq(classEnrollments.status, 'ativa'),
                ),
              )
              .orderBy(desc(classEnrollments.activatedAt), desc(classEnrollments.id))
              .limit(1)
      if (!found) return null
      const [session] = await tx
        .select()
        .from(classSessions)
        .where(
          and(
            eq(classSessions.institutionId, institutionId),
            eq(classSessions.classId, found.id),
            isNull(classSessions.closedAt),
          ),
        )
        .limit(1)
      return {
        classId: found.id,
        grade: found.grade,
        ageBand: found.ageBand,
        zappyRule: found.zappyRule,
        session: session ? sessionRecord(session) : null,
      }
    })
  }

  familyThreads(
    profileId: string,
    limits: { threads: number; messages: number },
  ): Promise<FamilyThreadRecord[]> {
    return withStaff(this.db, async (tx) => {
      const threads = await tx
        .select({
          id: assignmentThreads.id,
          institutionId: assignmentThreads.institutionId,
          activityId: assignments.id,
          activityTitle: assignments.contentTitle,
          className: classes.name,
          institutionName: institutions.name,
          studentName: learnerRegistrations.fullName,
        })
        .from(assignmentThreads)
        .innerJoin(classEnrollments, eq(classEnrollments.id, assignmentThreads.classEnrollmentId))
        .innerJoin(
          learnerRegistrations,
          eq(learnerRegistrations.id, classEnrollments.registrationId),
        )
        .innerJoin(assignments, eq(assignments.id, assignmentThreads.assignmentId))
        .innerJoin(classes, eq(classes.id, assignments.classId))
        .innerJoin(institutions, eq(institutions.id, assignmentThreads.institutionId))
        // O filtro de AUTORIZAÇÃO: só as conversas do perfil que o auth disse ser da família.
        .where(eq(classEnrollments.profileId, profileId))
        .orderBy(desc(assignmentThreads.createdAt), desc(assignmentThreads.id))
        .limit(limits.threads)
      if (!threads.length) return []
      const out: FamilyThreadRecord[] = []
      for (const thread of threads) {
        const messages = await tx
          .select(messageColumns)
          .from(assignmentMessages)
          .where(eq(assignmentMessages.threadId, thread.id))
          .orderBy(desc(assignmentMessages.createdAt), desc(assignmentMessages.id))
          .limit(limits.messages)
        const teacherIds = [
          ...new Set(
            messages.filter((m) => m.row.authorKind === 'professor').map((m) => m.row.authorUserId),
          ),
        ]
        const names = teacherIds.length
          ? await tx
              .selectDistinctOn([invitations.acceptedUserId], {
                userId: invitations.acceptedUserId,
                name: invitations.acceptedName,
              })
              .from(invitations)
              .where(
                and(
                  eq(invitations.institutionId, thread.institutionId),
                  inArray(invitations.acceptedUserId, teacherIds),
                  inArray(invitations.status, ['accepted', 'ended']),
                ),
              )
              .orderBy(asc(invitations.acceptedUserId), desc(invitations.acceptedAt))
          : []
        const nameOf = new Map(names.map((row) => [row.userId ?? '', row.name]))
        out.push({
          institutionName: thread.institutionName,
          className: thread.className,
          activityId: thread.activityId,
          activityTitle: thread.activityTitle ?? '',
          messages: messages.map((m) => ({
            ...messageRecord(m),
            authorName:
              m.row.authorKind === 'professor'
                ? (nameOf.get(m.row.authorUserId) ?? null)
                : thread.studentName,
          })),
        })
      }
      return out
    })
  }

  /**
   * Lote F: as matrículas ATIVAS do perfil (o filtro de AUTORIZAÇÃO: só o perfil que o auth disse ser
   * da família), com a escola, a turma, quem dá aula (convite aceito) e as atividades que ele
   * recebeu. Nada dos colegas, do resultado nem da conversa: a conversa é a leitura irmã.
   */
  familySchool(profileId: string, limits: { activities: number }): Promise<FamilySchoolRecord[]> {
    return withStaff(this.db, async (tx) => {
      const enrollments = await tx
        .select({
          id: classEnrollments.id,
          institutionId: classEnrollments.institutionId,
          classId: classEnrollments.classId,
          activatedAt: classEnrollments.activatedAt,
          className: classes.name,
          grade: classes.grade,
          institutionName: institutions.name,
          unitName: institutions.unitName,
        })
        .from(classEnrollments)
        .innerJoin(
          classes,
          and(
            eq(classes.id, classEnrollments.classId),
            eq(classes.institutionId, classEnrollments.institutionId),
          ),
        )
        .innerJoin(institutions, eq(institutions.id, classEnrollments.institutionId))
        .where(and(eq(classEnrollments.profileId, profileId), eq(classEnrollments.status, 'ativa')))
        .orderBy(asc(institutions.name), asc(classEnrollments.id))
        .limit(10)
      const out: FamilySchoolRecord[] = []
      for (const enrollment of enrollments) {
        const teachers = await tx
          .selectDistinctOn([classTeachers.userId], {
            userId: classTeachers.userId,
            name: invitations.acceptedName,
            since: classTeachers.createdAt,
          })
          .from(classTeachers)
          .innerJoin(
            invitations,
            and(
              eq(invitations.institutionId, classTeachers.institutionId),
              eq(invitations.acceptedUserId, classTeachers.userId),
              eq(invitations.status, 'accepted'),
            ),
          )
          .where(
            and(
              eq(classTeachers.classId, enrollment.classId),
              eq(classTeachers.institutionId, enrollment.institutionId),
            ),
          )
          .orderBy(asc(classTeachers.userId), desc(invitations.acceptedAt))
        const activities = await tx
          .select({ row: assignments, receivedAt: assignmentStudents.createdAt })
          .from(assignmentStudents)
          .innerJoin(
            assignments,
            and(
              eq(assignments.id, assignmentStudents.assignmentId),
              eq(assignments.institutionId, assignmentStudents.institutionId),
            ),
          )
          .where(
            and(
              eq(assignmentStudents.classEnrollmentId, enrollment.id),
              eq(assignmentStudents.institutionId, enrollment.institutionId),
              CLASS_ACTIVITY,
              inArray(assignments.status, ['ativa', 'encerrada']),
            ),
          )
          .orderBy(
            sql`case when ${assignments.status} = 'ativa' then 0 else 1 end`,
            desc(sql`coalesce(${assignments.endedAt}, ${assignmentStudents.createdAt})`),
            desc(assignments.id),
          )
          .limit(limits.activities)
        out.push({
          institutionName: enrollment.institutionName,
          unitName: enrollment.unitName,
          className: enrollment.className,
          grade: enrollment.grade,
          teacherNames: teachers
            .sort((a, b) => a.since.getTime() - b.since.getTime())
            .flatMap((teacher) => (teacher.name ? [teacher.name] : [])),
          activeSince: iso(enrollment.activatedAt),
          activities: activities.map(({ row, receivedAt }) => ({
            activityId: row.id,
            content: {
              kind: required(row.contentKind, 'content_kind'),
              id: required(row.contentRefId, 'content_ref_id'),
              revisionId: required(row.contentRevisionId, 'content_revision_id'),
              title: required(row.contentTitle, 'content_title'),
              parentId: required(row.contentParentId, 'content_parent_id'),
              parentTitle: required(row.contentParentTitle, 'content_parent_title'),
              number: row.contentNumber,
            },
            status: row.status === 'ativa' ? 'ativa' : 'encerrada',
            dueAt: iso(row.dueAt),
            mayContinueAtHome: row.mayContinueAtHome,
            receivedAt: receivedAt.toISOString(),
            endedAt: iso(row.endedAt),
          })),
        })
      }
      return out
    })
  }
  /**
   * Marco B (B3): as atividades abertas que o perfil recebeu nas matrículas ATIVAS (o filtro de
   * AUTORIZAÇÃO é o perfil já conferido), com a escola, a turma, quem passou e os recados da
   * professora que ele ainda não leu. As só de sala também vêm (a tela marca "Fazer na escola").
   */
  learnerHomeActivities(profileId: string, limit: number): Promise<LearnerHomeActivityRecord[]> {
    return withStaff(this.db, async (tx) => {
      const unread = sql<number>`(
        select count(*)::int from ${assignmentMessages}
        join ${assignmentThreads} on ${assignmentThreads.id} = ${assignmentMessages.threadId}
        where ${assignmentThreads.assignmentId} = ${assignments.id}
          and ${assignmentThreads.classEnrollmentId} = ${classEnrollments.id}
          and ${assignmentMessages.authorKind} = 'professor'
          and ${assignmentMessages.readByStudentAt} is null)`
      const rows = await tx
        .select({
          row: assignments,
          receivedAt: assignmentStudents.createdAt,
          className: classes.name,
          institutionName: institutions.name,
          unread,
        })
        .from(classEnrollments)
        .innerJoin(
          assignmentStudents,
          and(
            eq(assignmentStudents.classEnrollmentId, classEnrollments.id),
            eq(assignmentStudents.institutionId, classEnrollments.institutionId),
          ),
        )
        .innerJoin(
          assignments,
          and(
            eq(assignments.id, assignmentStudents.assignmentId),
            eq(assignments.institutionId, assignmentStudents.institutionId),
          ),
        )
        .innerJoin(
          classes,
          and(
            eq(classes.id, classEnrollments.classId),
            eq(classes.institutionId, classEnrollments.institutionId),
          ),
        )
        .innerJoin(institutions, eq(institutions.id, classEnrollments.institutionId))
        .where(
          and(
            eq(classEnrollments.profileId, profileId),
            eq(classEnrollments.status, 'ativa'),
            CLASS_ACTIVITY,
            eq(assignments.status, 'ativa'),
          ),
        )
        .orderBy(
          sql`${assignments.dueAt} asc nulls last`,
          desc(assignmentStudents.createdAt),
          desc(assignments.id),
        )
        .limit(limit)
      const seen = new Set<string>()
      return rows.flatMap(({ row, receivedAt, className, institutionName, unread: count }) => {
        if (seen.has(row.id)) return []
        seen.add(row.id)
        return [
          {
            activityId: row.id,
            institutionName,
            className,
            content: {
              kind: required(row.contentKind, 'content_kind'),
              id: required(row.contentRefId, 'content_ref_id'),
              revisionId: required(row.contentRevisionId, 'content_revision_id'),
              title: required(row.contentTitle, 'content_title'),
              parentId: required(row.contentParentId, 'content_parent_id'),
              parentTitle: required(row.contentParentTitle, 'content_parent_title'),
              number: row.contentNumber,
            },
            dueAt: iso(row.dueAt),
            mayContinueAtHome: row.mayContinueAtHome,
            teacherName: row.createdByName,
            unreadMessages: Number(count ?? 0),
            receivedAt: receivedAt.toISOString(),
          },
        ]
      })
    })
  }
}
