import {
  SCHOOL_ENROLLMENT_OPEN_STATUSES,
  type SchoolEnrollmentStatus,
} from '@sistemazero/core/institutions'
import { type AnyColumn, and, asc, desc, eq, inArray, lt, or, type SQL, sql } from 'drizzle-orm'
import {
  type ClassEnrollmentPatch,
  type ClassEnrollmentRecord,
  type ClassEnrollmentWithClass,
  type ImportBatchPatch,
  type ImportBatchRecord,
  type LearnerRegistrationPatch,
  type LearnerRegistrationRecord,
  type NewClassEnrollment,
  type NewImportBatch,
  type NewLearnerRegistration,
  type SchoolExportRow,
  type SchoolSeatCounts,
  type SchoolStudentRecord,
  type SchoolStudentsFilter,
  type SchoolStudentsPage,
  STRIPPED_IMPORT_ROW_FIELDS,
} from '../../../domain/school-students'
import { classEnrollments, classes, importBatches, learnerRegistrations } from './schema'
import type { Transaction } from './tenant'

// Sistema Zero Escola, lote E3 (04/12/2026): o cadastro do aluno, a matrícula na turma e a planilha
// enviada. As funções recebem a transação do espaço (`withInstitution`: a política filtra, nada de
// filtro por `institution_id`) ou da equipe (`withStaff`: `institutionId` dito, filtro de
// AUTORIZAÇÃO). Quem usa é o `DrizzleSchoolTx` (`school.repository.ts`).

type RegistrationRow = typeof learnerRegistrations.$inferSelect
type EnrollmentRow = typeof classEnrollments.$inferSelect
type BatchRow = typeof importBatches.$inferSelect

const OPEN = [...SCHOOL_ENROLLMENT_OPEN_STATUSES]

/** `eq(coluna, id)` quando a escola é dita (papel da equipe); nada no papel do espaço (a política). */
function scoped(column: AnyColumn, institutionId: string | null): SQL | undefined {
  return institutionId === null ? undefined : eq(column, institutionId)
}

/** O instante em ISO (a coluna chega como `Date`; o texto do driver também é aceito). */
function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}

function isoOrNull(value: Date | string | null): string | null {
  return value === null ? null : iso(value)
}

function registrationRecord(row: RegistrationRow): LearnerRegistrationRecord {
  return {
    id: row.id,
    stableKey: row.stableKey,
    nameKey: row.nameKey,
    fullName: row.fullName,
    birthDate: row.birthDate,
    className: row.className,
    classId: row.classId,
    guardianEmail: row.guardianEmail,
    sourceBatchId: row.sourceBatchId,
    status: row.status,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  }
}

function enrollmentRecord(row: EnrollmentRow): ClassEnrollmentRecord {
  return {
    id: row.id,
    classId: row.classId,
    registrationId: row.registrationId,
    profileId: row.profileId,
    status: row.status,
    startedAt: iso(row.startedAt),
    activatedAt: isoOrNull(row.activatedAt),
    endedAt: isoOrNull(row.endedAt),
    endedReason: row.endedReason,
    deleteAfter: row.deleteAfter,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  }
}

function batchRecord(row: BatchRow): ImportBatchRecord {
  return {
    id: row.id,
    schoolYearId: row.schoolYearId,
    status: row.status,
    fileName: row.fileName,
    rowCount: row.rowCount,
    rows: row.rows.map((r) => ({ ...r })),
    createdBy: row.createdBy,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    appliedAt: isoOrNull(row.appliedAt),
  }
}

/**
 * Trava as vagas da escola até o fim da transação (trava de transação por escola): matricular,
 * ativar, mudar de turma, salvar a planilha, baixar o limite da turma e mudar o contrato passam um de
 * cada vez. Ordem das travas: a linha do contrato, a dos professores e, por último, a das vagas.
 */
export async function lockSchoolSeats(tx: Transaction, institutionId: string): Promise<void> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`institutions:seats:${institutionId}`}, 0))`,
  )
}

/** As matrículas ativas (`used`) e as solicitadas (`reserved`). */
export async function seatCountsOf(
  tx: Transaction,
  institutionId: string | null,
): Promise<SchoolSeatCounts> {
  const [row] = await tx
    .select({
      used: sql<number>`count(*) filter (where ${classEnrollments.status} = 'ativa')::int`,
      reserved: sql<number>`count(*) filter (where ${classEnrollments.status} = 'solicitada')::int`,
    })
    .from(classEnrollments)
    .where(
      and(
        scoped(classEnrollments.institutionId, institutionId),
        inArray(classEnrollments.status, OPEN),
      ),
    )
  return { used: Number(row?.used ?? 0), reserved: Number(row?.reserved ?? 0) }
}

/**
 * G (revisão): as vagas usadas (as matrículas ATIVAS, a mesma conta de `seatCountsOf`) de cada escola
 * pedida, numa leitura só. A escola sem matrícula ativa fica fora do mapa. Papel da equipe: o filtro
 * pelas escolas pedidas é de AUTORIZAÇÃO.
 */
export async function seatsUsedByInstitutionOf(
  tx: Transaction,
  institutionIds: readonly string[],
): Promise<Map<string, number>> {
  if (!institutionIds.length) return new Map()
  const rows = await tx
    .select({ institutionId: classEnrollments.institutionId, n: sql<number>`count(*)::int` })
    .from(classEnrollments)
    .where(
      and(
        inArray(classEnrollments.institutionId, [...institutionIds]),
        eq(classEnrollments.status, 'ativa'),
      ),
    )
    .groupBy(classEnrollments.institutionId)
  return new Map(rows.map((row) => [row.institutionId, Number(row.n)]))
}

/** Quantas matrículas abertas em cada turma pedida (as que contam no limite da turma). */
export async function studentsByClassOf(
  tx: Transaction,
  classIds: readonly string[],
): Promise<Map<string, number>> {
  if (!classIds.length) return new Map()
  const rows = await tx
    .select({ classId: classEnrollments.classId, n: sql<number>`count(*)::int` })
    .from(classEnrollments)
    .where(
      and(inArray(classEnrollments.classId, [...classIds]), inArray(classEnrollments.status, OPEN)),
    )
    .groupBy(classEnrollments.classId)
  return new Map(rows.map((row) => [row.classId, Number(row.n)]))
}

export async function registrationsByKeys(
  tx: Transaction,
  keys: readonly string[],
): Promise<LearnerRegistrationRecord[]> {
  if (!keys.length) return []
  const rows = await tx
    .select()
    .from(learnerRegistrations)
    .where(
      or(
        inArray(learnerRegistrations.stableKey, [...keys]),
        inArray(learnerRegistrations.nameKey, [...keys]),
      ),
    )
  return rows.map(registrationRecord)
}

export async function openEnrollmentsOf(
  tx: Transaction,
  registrationIds: readonly string[],
): Promise<ClassEnrollmentWithClass[]> {
  if (!registrationIds.length) return []
  const rows = await tx
    .select({ row: classEnrollments, className: classes.name, schoolYearId: classes.schoolYearId })
    .from(classEnrollments)
    .innerJoin(classes, eq(classes.id, classEnrollments.classId))
    .where(
      and(
        inArray(classEnrollments.registrationId, [...registrationIds]),
        inArray(classEnrollments.status, OPEN),
      ),
    )
  return rows.map((r) => ({
    ...enrollmentRecord(r.row),
    className: r.className,
    schoolYearId: r.schoolYearId,
  }))
}

export async function createRegistration(
  tx: Transaction,
  institutionId: string,
  input: NewLearnerRegistration,
): Promise<LearnerRegistrationRecord> {
  const [row] = await tx
    .insert(learnerRegistrations)
    .values({ institutionId, ...input })
    .returning()
  if (!row) throw new Error('Cadastro não gravado')
  return registrationRecord(row)
}

export async function updateRegistration(
  tx: Transaction,
  id: string,
  patch: LearnerRegistrationPatch,
): Promise<LearnerRegistrationRecord | null> {
  const [row] = await tx
    .update(learnerRegistrations)
    .set({ ...patch, updatedAt: sql`now()` })
    .where(eq(learnerRegistrations.id, id))
    .returning()
  return row ? registrationRecord(row) : null
}

export async function createEnrollment(
  tx: Transaction,
  institutionId: string,
  input: NewClassEnrollment,
): Promise<ClassEnrollmentRecord> {
  const [row] = await tx
    .insert(classEnrollments)
    .values({ institutionId, ...input })
    .returning()
  if (!row) throw new Error('Matrícula não gravada')
  return enrollmentRecord(row)
}

export async function findEnrollment(
  tx: Transaction,
  id: string,
  lock?: 'update' | 'share',
): Promise<ClassEnrollmentRecord | null> {
  const query = tx.select().from(classEnrollments).where(eq(classEnrollments.id, id)).limit(1)
  const [row] = await (lock ? query.for(lock) : query)
  return row ? enrollmentRecord(row) : null
}

export async function updateEnrollment(
  tx: Transaction,
  id: string,
  expected: readonly SchoolEnrollmentStatus[],
  patch: ClassEnrollmentPatch,
): Promise<ClassEnrollmentRecord | null> {
  const [row] = await tx
    .update(classEnrollments)
    .set({ ...patch, updatedAt: sql`now()` })
    .where(and(eq(classEnrollments.id, id), inArray(classEnrollments.status, [...expected])))
    .returning()
  return row ? enrollmentRecord(row) : null
}

/** Arquiva os cadastros pedidos que ficaram sem matrícula aberta. */
export async function archiveWithoutOpenEnrollment(
  tx: Transaction,
  registrationIds: readonly string[],
): Promise<void> {
  if (!registrationIds.length) return
  await tx
    .update(learnerRegistrations)
    .set({ status: 'arquivada', updatedAt: sql`now()` })
    .where(
      and(
        inArray(learnerRegistrations.id, [...new Set(registrationIds)]),
        sql`${learnerRegistrations.status} <> 'arquivada'`,
        sql`not exists (select 1 from ${classEnrollments} e where e.registration_id = ${learnerRegistrations.id} and e.status in ('solicitada','ativa'))`,
      ),
    )
}

export async function endEnrollmentsOfYear(
  tx: Transaction,
  yearId: string,
  at: Date,
  deleteAfter: string,
): Promise<number> {
  const ended = await tx
    .update(classEnrollments)
    .set({
      status: 'encerrada',
      endedAt: at,
      endedReason: 'fim_do_ano',
      deleteAfter,
      updatedAt: sql`now()`,
    })
    .where(
      and(
        inArray(classEnrollments.status, OPEN),
        inArray(
          classEnrollments.classId,
          tx.select({ id: classes.id }).from(classes).where(eq(classes.schoolYearId, yearId)),
        ),
      ),
    )
    .returning({ registrationId: classEnrollments.registrationId })
  await archiveWithoutOpenEnrollment(
    tx,
    ended.map((row) => row.registrationId),
  )
  return ended.length
}

/**
 * Os alunos com a matrícula "de agora" de cada um: a aberta ou, sem ela, a mais nova (o único
 * parcial garante uma aberta por cadastro). Sem situação no filtro, só as matrículas abertas. Em
 * páginas por nome e id (revisão da E3): `(full_name, id) > (o último da página anterior)`, a mesma
 * ordem e a mesma collation do `order by`, com o índice `learner_registrations_name_idx`.
 */
export async function studentsOf(
  tx: Transaction,
  filter: SchoolStudentsFilter & { registrationId?: string },
  page: SchoolStudentsPage,
): Promise<SchoolStudentRecord[]> {
  if (filter.enrollmentIds?.length === 0) return []
  const current = tx
    .selectDistinctOn([classEnrollments.registrationId], {
      id: classEnrollments.id,
      registrationId: classEnrollments.registrationId,
      classId: classEnrollments.classId,
      profileId: classEnrollments.profileId,
      status: classEnrollments.status,
      startedAt: classEnrollments.startedAt,
      activatedAt: classEnrollments.activatedAt,
      endedAt: classEnrollments.endedAt,
      endedReason: classEnrollments.endedReason,
      deleteAfter: classEnrollments.deleteAfter,
      createdAt: classEnrollments.createdAt,
      updatedAt: classEnrollments.updatedAt,
    })
    .from(classEnrollments)
    .orderBy(
      classEnrollments.registrationId,
      sql`(${classEnrollments.status} = 'encerrada')`,
      desc(classEnrollments.createdAt),
      desc(classEnrollments.id),
    )
    .as('current_enrollment')
  const statusFilter = filter.registrationId
    ? undefined
    : filter.status
      ? eq(current.status, filter.status)
      : inArray(current.status, OPEN)
  const rows = await tx
    .select({
      registration: learnerRegistrations,
      enrollmentId: current.id,
      classId: current.classId,
      profileId: current.profileId,
      status: current.status,
      startedAt: current.startedAt,
      activatedAt: current.activatedAt,
      endedAt: current.endedAt,
      endedReason: current.endedReason,
      deleteAfter: current.deleteAfter,
      createdAt: current.createdAt,
      updatedAt: current.updatedAt,
      className: classes.name,
      schoolYearId: classes.schoolYearId,
    })
    .from(learnerRegistrations)
    .leftJoin(current, eq(current.registrationId, learnerRegistrations.id))
    .leftJoin(classes, eq(classes.id, current.classId))
    .where(
      and(
        filter.registrationId ? eq(learnerRegistrations.id, filter.registrationId) : undefined,
        filter.classId ? eq(current.classId, filter.classId) : undefined,
        filter.enrollmentIds ? inArray(current.id, [...filter.enrollmentIds]) : undefined,
        statusFilter,
        page.after
          ? sql`(${learnerRegistrations.fullName}, ${learnerRegistrations.id}) > (${page.after.fullName}, ${page.after.id}::uuid)`
          : undefined,
      ),
    )
    .orderBy(asc(learnerRegistrations.fullName), asc(learnerRegistrations.id))
    .limit(page.limit)
  return rows.map((r) => ({
    registration: registrationRecord(r.registration),
    enrollment:
      r.enrollmentId && r.classId && r.status && r.startedAt && r.createdAt && r.updatedAt
        ? {
            id: r.enrollmentId,
            classId: r.classId,
            registrationId: r.registration.id,
            profileId: r.profileId ?? null,
            status: r.status,
            startedAt: iso(r.startedAt),
            activatedAt: isoOrNull(r.activatedAt ?? null),
            endedAt: isoOrNull(r.endedAt ?? null),
            endedReason: r.endedReason ?? null,
            deleteAfter: r.deleteAfter ?? null,
            createdAt: iso(r.createdAt),
            updatedAt: iso(r.updatedAt),
            className: r.className ?? '',
            schoolYearId: r.schoolYearId ?? '',
          }
        : null,
  }))
}

export async function studentCountsOf(
  tx: Transaction,
): Promise<{ solicitada: number; ativa: number; arquivada: number }> {
  const { used, reserved } = await seatCountsOf(tx, null)
  const [row] = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(learnerRegistrations)
    .where(eq(learnerRegistrations.status, 'arquivada'))
  return { solicitada: reserved, ativa: used, arquivada: Number(row?.n ?? 0) }
}

export async function createBatch(
  tx: Transaction,
  institutionId: string,
  input: NewImportBatch,
): Promise<ImportBatchRecord> {
  const [row] = await tx
    .insert(importBatches)
    .values({ institutionId, ...input })
    .returning()
  if (!row) throw new Error('Planilha não gravada')
  return batchRecord(row)
}

export async function findBatch(
  tx: Transaction,
  id: string,
  lock?: 'update' | 'share',
): Promise<ImportBatchRecord | null> {
  const query = tx.select().from(importBatches).where(eq(importBatches.id, id)).limit(1)
  const [row] = await (lock ? query.for(lock) : query)
  return row ? batchRecord(row) : null
}

export async function updateBatch(
  tx: Transaction,
  id: string,
  patch: ImportBatchPatch,
): Promise<ImportBatchRecord | null> {
  const [row] = await tx
    .update(importBatches)
    .set({ ...patch, updatedAt: sql`now()` })
    .where(eq(importBatches.id, id))
    .returning()
  return row ? batchRecord(row) : null
}

/**
 * Revisão da E3: descarta as prévias criadas antes de `before` e tira das linhas os dados dos alunos
 * (`STRIPPED_IMPORT_ROW_FIELDS` por cima de cada linha do `jsonb`, na ordem). No espaço, a política
 * filtra a escola (`institutionId` nulo); na equipe, `null` alcança todas. `skip locked`: a prévia
 * travada por quem salva ou descarta agora fica para a próxima vez, e ninguém espera ninguém.
 */
export async function expireImportPreviews(
  tx: Transaction,
  before: Date,
  institutionId: string | null = null,
): Promise<number> {
  const stale = await tx
    .select({ id: importBatches.id })
    .from(importBatches)
    .where(
      and(
        scoped(importBatches.institutionId, institutionId),
        eq(importBatches.status, 'previa'),
        lt(importBatches.createdAt, before),
      ),
    )
    .orderBy(asc(importBatches.id))
    .for('update', { skipLocked: true })
  if (!stale.length) return 0
  const expired = await tx
    .update(importBatches)
    .set({
      status: 'descartada',
      rows: sql`coalesce((select jsonb_agg(r.value || ${JSON.stringify(STRIPPED_IMPORT_ROW_FIELDS)}::jsonb order by r.ordinality) from jsonb_array_elements(${importBatches.rows}) with ordinality as r), '[]'::jsonb)`,
      updatedAt: sql`now()`,
    })
    .where(
      and(
        inArray(
          importBatches.id,
          stale.map((batch) => batch.id),
        ),
        eq(importBatches.status, 'previa'),
      ),
    )
    .returning({ id: importBatches.id })
  return expired.length
}

export async function exportRowsOf(tx: Transaction, yearId: string): Promise<SchoolExportRow[]> {
  const rows = await tx
    .select({
      className: classes.name,
      fullName: learnerRegistrations.fullName,
      birthDate: learnerRegistrations.birthDate,
      guardianEmail: learnerRegistrations.guardianEmail,
      status: classEnrollments.status,
      startedAt: classEnrollments.startedAt,
      activatedAt: classEnrollments.activatedAt,
      endedAt: classEnrollments.endedAt,
      endedReason: classEnrollments.endedReason,
      deleteAfter: classEnrollments.deleteAfter,
    })
    .from(classEnrollments)
    .innerJoin(classes, eq(classes.id, classEnrollments.classId))
    .innerJoin(learnerRegistrations, eq(learnerRegistrations.id, classEnrollments.registrationId))
    .where(eq(classes.schoolYearId, yearId))
    .orderBy(
      asc(classes.name),
      asc(learnerRegistrations.fullName),
      asc(classEnrollments.startedAt),
      asc(classEnrollments.id),
    )
  return rows.map((r) => ({
    ...r,
    startedAt: iso(r.startedAt),
    activatedAt: isoOrNull(r.activatedAt),
    endedAt: isoOrNull(r.endedAt),
  }))
}
