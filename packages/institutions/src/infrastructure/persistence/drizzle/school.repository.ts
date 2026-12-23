import {
  SCHOOL_CONTRACT_IN_FORCE_STATUSES,
  type SchoolAdminClassView,
  type SchoolChargeStatus,
  type SchoolContractStatus,
  type SchoolEnrollmentStatus,
  type SchoolStaffRole,
  type SchoolWorkshopMaterialization,
} from '@sistemazero/core/institutions'
import { SCHOOL_MAX_TEACHERS } from '@sistemazero/core/school-pricing'
import {
  type AnyColumn,
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  ne,
  notInArray,
  type SQL,
  sql,
} from 'drizzle-orm'
import {
  type ChargeChange,
  type ChargeRecord,
  type ContractChange,
  type ContractModuleRecord,
  type ContractPlan,
  type ContractRecord,
  type EducatorDelegationRecord,
  type ImplantationStepChange,
  type ImplantationStepRecord,
  type NewCharge,
  type NewContract,
  type NewEducatorDelegation,
  type NewImplantationStep,
  type NewSchoolClass,
  type NewSchoolYear,
  type NewWorkshopOffering,
  type NewWorkshopSchedule,
  type SchoolClassPatch,
  type SchoolClassRecord,
  SchoolConflictError,
  type SchoolInstitution,
  type SchoolMemberRef,
  type SchoolRowLock,
  type SchoolRun,
  type SchoolStaffPerson,
  type SchoolStaffRepository,
  type SchoolSummaryRecord,
  type SchoolTeacherCounts,
  type SchoolTenantRepository,
  type SchoolTenantTx,
  type SchoolYearPatch,
  type SchoolYearRecord,
  type WorkshopOfferingChange,
  type WorkshopOfferingRecord,
  type WorkshopScheduleRecord,
} from '../../../domain/school'
import type {
  ClassEnrollmentPatch,
  ClassEnrollmentRecord,
  ClassEnrollmentWithClass,
  ImportBatchPatch,
  ImportBatchRecord,
  LearnerRegistrationPatch,
  LearnerRegistrationRecord,
  NewClassEnrollment,
  NewImportBatch,
  NewLearnerRegistration,
  SchoolExportRow,
  SchoolSeatCounts,
  SchoolStudentRecord,
  SchoolStudentsFilter,
  SchoolStudentsPage,
} from '../../../domain/school-students'
import type { Database } from './db'
import { isUniqueViolation, uniqueConstraintName } from './pg-errors'
import {
  charges,
  classEnrollments,
  classes,
  classTeachers,
  contractModules,
  contracts,
  educatorDelegations,
  implantationSteps,
  institutions,
  invitations,
  learnerRegistrations,
  schoolYears,
  workshopOfferings,
  workshopSchedules,
} from './schema'
import * as students from './school-students.repository'
import { type Transaction, withInstitution, withStaff } from './tenant'

// Sistema Zero Escola, lote E2 (04/12/2026): o ano letivo, as turmas, quem dá aula, o contrato, as
// bibliotecas, as cobranças e a implantação. Duas portas: o espaço da escola (`withInstitution`, a
// política filtra) e a equipe do Sistema Zero (`withStaff`, toda consulta filtra pela escola pedida).

type ContractRow = typeof contracts.$inferSelect
type ChargeRow = typeof charges.$inferSelect
type StepRow = typeof implantationSteps.$inferSelect
type YearRow = typeof schoolYears.$inferSelect
type ClassRow = typeof classes.$inferSelect

/** A frase de cada único das tabelas da escola (o 23505 vira 409 `SCHOOL_CONFLICT`). */
export const SCHOOL_CONFLICT_MESSAGES: Readonly<Record<string, string>> = {
  school_years_label_uq: 'Já existe um ano letivo com este nome.',
  school_years_active_uq:
    'Já existe um ano letivo em andamento. Encerre o atual antes de começar outro.',
  classes_name_uq: 'Já existe uma turma com este nome neste ano letivo.',
  contracts_in_force_uq:
    'Esta escola já tem um contrato em vigor. Encerre o atual antes de ativar outro.',
  charges_month_uq: 'Já existe uma cobrança deste tipo para este mês.',
  charges_implantation_uq: 'A implantação deste contrato já foi cobrada.',
  // E3: os únicos da matrícula e do cadastro (as travas das vagas fazem a conta antes; estas são a
  // guarda do banco).
  class_enrollments_open_uq: 'Este aluno já tem uma matrícula aberta nesta escola.',
  learner_registrations_stable_key_uq: 'Este aluno já está cadastrado nesta escola.',
  // E4: a atividade da turma e a aula em sala.
  assignments_request_uq: 'Esta atividade já foi criada. Abra a lista de novo.',
  class_sessions_open_uq:
    'Esta turma já está em aula. Encerre a aula de agora antes de começar outra.',
  // E-2 das oficinas: uma delegação em aberto por pessoa (a trava faz a conta antes).
  educator_delegations_open_uq:
    'Esta pessoa já tem uma delegação das oficinas. Revogue a atual antes de conceder outra.',
}

/** Roda e troca a violação de único pela frase da regra (a transação já caiu inteira). */
export async function withConflicts<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    const name = uniqueConstraintName(error)
    throw new SchoolConflictError(
      (name ? SCHOOL_CONFLICT_MESSAGES[name] : undefined) ??
        'Já existe um item igual nesta escola.',
      name,
    )
  }
}

function iso(value: Date | null): string | null {
  return value ? value.toISOString() : null
}

function scheduleRecord(row: typeof workshopSchedules.$inferSelect): WorkshopScheduleRecord {
  return {
    id: row.id,
    offeringId: row.offeringId,
    offeringVersion: row.offeringVersion,
    offeringTitle: row.offeringTitle,
    format: row.format,
    classId: row.classId,
    conductorUserIds: [...row.conductorUserIds],
    encounters: row.encounters.map((encounter) => ({ ...encounter })),
    status: row.status,
    version: row.version,
    previousId: row.previousId,
    replacedById: row.replacedById,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    cancelledAt: iso(row.cancelledAt),
    materialization: row.materialization ?? null,
    recordingRetentionDays: row.recordingRetentionDays ?? null,
  }
}

function offeringRecord(row: typeof workshopOfferings.$inferSelect): WorkshopOfferingRecord {
  return {
    id: row.id,
    courseId: row.courseId,
    courseTitle: row.courseTitle,
    format: row.format,
    title: row.title,
    logistics: row.logistics,
    lessons: row.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title })),
    version: row.version,
    status: row.status,
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function delegationRecord(row: typeof educatorDelegations.$inferSelect): EducatorDelegationRecord {
  return {
    id: row.id,
    userId: row.userId,
    label: row.label,
    actions: [...row.actions],
    allClasses: row.allClasses,
    classIds: [...row.classIds],
    formats: [...row.formats],
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    revokedAt: iso(row.revokedAt),
    revokedBy: row.revokedBy,
  }
}

function contractRecord(row: ContractRow, modules: ContractModuleRecord[]): ContractRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    status: row.status,
    seats: row.seats,
    maxTeachers: row.maxTeachers,
    priceBands: row.priceBands.map((band) => ({ ...band })),
    implantationCents: row.implantationCents,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    noticeOn: row.noticeOn,
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    modules,
  }
}

function chargeRecord(row: ChargeRow): ChargeRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    contractId: row.contractId,
    kind: row.kind,
    month: row.month,
    seats: row.seats,
    amountCents: row.amountCents,
    dueOn: row.dueOn,
    status: row.status,
    pixText: row.pixText,
    invoiceStorageKey: row.invoiceStorageKey,
    paidAt: iso(row.paidAt),
    createdBy: row.createdBy,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function stepRecord(row: StepRow): ImplantationStepRecord {
  return {
    id: row.id,
    institutionId: row.institutionId,
    contractId: row.contractId,
    kind: row.kind,
    title: row.title,
    detail: row.detail,
    scheduledAt: iso(row.scheduledAt),
    doneAt: iso(row.doneAt),
    sort: row.sort,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function yearRecord(row: YearRow): SchoolYearRecord {
  return {
    id: row.id,
    label: row.label,
    startsOn: row.startsOn,
    endsOn: row.endsOn,
    status: row.status,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

function classRecord(row: ClassRow, teacherIds: string[]): SchoolClassRecord {
  return {
    id: row.id,
    schoolYearId: row.schoolYearId,
    name: row.name,
    grade: row.grade,
    shift: row.shift,
    capacity: row.capacity,
    zappyRule: row.zappyRule,
    ageBand: row.ageBand,
    rankingEnabled: row.rankingEnabled,
    multiplayerEnabled: row.multiplayerEnabled,
    status: row.status,
    endedAt: iso(row.endedAt),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    teacherIds,
  }
}

/** `eq(coluna, id)` quando a escola é dita (papel da equipe); nada no papel do espaço (a política). */
function scoped(column: AnyColumn, institutionId: string | null): SQL | undefined {
  return institutionId === null ? undefined : eq(column, institutionId)
}

// ── A contagem dos professores (convites e turmas) ──────────────────────────────────────────

/**
 * Trava a contagem de professores da escola até o fim da transação: convidar professor, pôr
 * professor numa turma e baixar o limite do contrato passam por aqui, um de cada vez por escola.
 */
export async function lockSchoolTeachers(tx: Transaction, institutionId: string): Promise<void> {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`institutions:teachers:${institutionId}`}, 0))`,
  )
}

/**
 * Até quantos professores cabem: o do contrato em vigor; sem contrato em vigor, o teto do plano
 * (4). `institutionId` nulo = papel do espaço (a política filtra).
 */
export async function schoolTeacherLimit(
  tx: Transaction,
  institutionId: string | null,
): Promise<number> {
  const [row] = await tx
    .select({ maxTeachers: contracts.maxTeachers })
    .from(contracts)
    .where(
      and(
        scoped(contracts.institutionId, institutionId),
        inArray(contracts.status, [...SCHOOL_CONTRACT_IN_FORCE_STATUSES]),
      ),
    )
    .limit(1)
  return row?.maxTeachers ?? SCHOOL_MAX_TEACHERS
}

/** Convites de professor que ocupam lugar no plano: enviados (também os vencidos) ou aceitos. */
export async function professorInvitationsTaken(
  tx: Transaction,
  institutionId: string | null,
): Promise<number> {
  const [row] = await tx
    .select({ n: sql<number>`count(*)::int` })
    .from(invitations)
    .where(
      and(
        scoped(invitations.institutionId, institutionId),
        eq(invitations.role, 'professor'),
        inArray(invitations.status, ['pending', 'accepted']),
      ),
    )
  return Number(row?.n ?? 0)
}

async function teacherCountsOf(
  tx: Transaction,
  institutionId: string | null,
): Promise<SchoolTeacherCounts> {
  const [row] = await tx
    .select({
      active: sql<number>`count(distinct ${invitations.acceptedUserId}) filter (where ${invitations.status} = 'accepted')::int`,
      invited: sql<number>`count(*) filter (where ${invitations.status} = 'pending')::int`,
    })
    .from(invitations)
    .where(and(scoped(invitations.institutionId, institutionId), eq(invitations.role, 'professor')))
  return { active: Number(row?.active ?? 0), invited: Number(row?.invited ?? 0) }
}

/**
 * As vagas usadas: as matrículas ATIVAS nas turmas (E3, `class_enrollments`). A inscrição antiga da
 * família pelo código (`enrollments`) não conta mais: o fluxo saiu no E1 e as linhas são histórico.
 */
async function seatsUsedOf(tx: Transaction, institutionId: string | null): Promise<number> {
  return (await students.seatCountsOf(tx, institutionId)).used
}

async function modulesOf(
  tx: Transaction,
  contractIds: readonly string[],
): Promise<Map<string, ContractModuleRecord[]>> {
  const out = new Map<string, ContractModuleRecord[]>()
  if (!contractIds.length) return out
  const rows = await tx
    .select()
    .from(contractModules)
    .where(inArray(contractModules.contractId, [...contractIds]))
    .orderBy(asc(contractModules.module))
  for (const row of rows) {
    const list = out.get(row.contractId) ?? []
    list.push({
      module: row.module,
      allClasses: row.allClasses,
      classIds: [...row.classIds],
      ...(row.workshopLimits ? { workshopLimits: row.workshopLimits } : {}),
    })
    out.set(row.contractId, list)
  }
  return out
}

async function contractsWithModules(
  tx: Transaction,
  rows: ContractRow[],
): Promise<ContractRecord[]> {
  const modules = await modulesOf(
    tx,
    rows.map((row) => row.id),
  )
  return rows.map((row) => contractRecord(row, modules.get(row.id) ?? []))
}

async function institutionOf(
  tx: Transaction,
  institutionId: string | null,
): Promise<SchoolInstitution | null> {
  const [row] = await tx
    .select({
      id: institutions.id,
      kind: institutions.kind,
      name: institutions.name,
      unitName: institutions.unitName,
      status: institutions.status,
    })
    .from(institutions)
    .where(scoped(institutions.id, institutionId))
    .limit(1)
  return row ?? null
}

async function chargesOf(tx: Transaction, institutionId: string | null): Promise<ChargeRecord[]> {
  const rows = await tx
    .select()
    .from(charges)
    .where(scoped(charges.institutionId, institutionId))
    .orderBy(desc(charges.month), desc(charges.createdAt), desc(charges.id))
  return rows.map(chargeRecord)
}

async function stepsOf(
  tx: Transaction,
  institutionId: string | null,
): Promise<ImplantationStepRecord[]> {
  const rows = await tx
    .select()
    .from(implantationSteps)
    .where(scoped(implantationSteps.institutionId, institutionId))
    .orderBy(
      asc(implantationSteps.sort),
      asc(implantationSteps.createdAt),
      asc(implantationSteps.id),
    )
  return rows.map(stepRecord)
}

function contractSet(change: ContractChange) {
  return {
    ...(change.status !== undefined ? { status: change.status } : {}),
    ...(change.seats !== undefined ? { seats: change.seats } : {}),
    ...(change.maxTeachers !== undefined ? { maxTeachers: change.maxTeachers } : {}),
    ...(change.priceBands !== undefined ? { priceBands: change.priceBands } : {}),
    ...(change.implantationCents !== undefined
      ? { implantationCents: change.implantationCents }
      : {}),
    ...(change.startsOn !== undefined ? { startsOn: change.startsOn } : {}),
    ...(change.endsOn !== undefined ? { endsOn: change.endsOn } : {}),
    ...(change.noticeOn !== undefined ? { noticeOn: change.noticeOn } : {}),
    updatedAt: sql`now()`,
  }
}

/**
 * A porta da equipe do Sistema Zero (Admin, papel `institutions_staff`). ⚠️ Toda consulta filtra
 * pela escola pedida: é filtro de AUTORIZAÇÃO (o papel da equipe vê todas).
 */
export class DrizzleSchoolStaffRepository implements SchoolStaffRepository {
  constructor(private readonly db: Database) {}

  institution(institutionId: string): Promise<SchoolInstitution | null> {
    return withStaff(this.db, (tx) => institutionOf(tx, institutionId))
  }

  contracts(institutionId: string): Promise<ContractRecord[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select()
        .from(contracts)
        .where(eq(contracts.institutionId, institutionId))
        .orderBy(desc(contracts.createdAt), desc(contracts.id))
      return contractsWithModules(tx, rows)
    })
  }

  contract(institutionId: string, contractId: string): Promise<ContractRecord | null> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select()
        .from(contracts)
        .where(and(eq(contracts.institutionId, institutionId), eq(contracts.id, contractId)))
        .limit(1)
      const [record] = await contractsWithModules(tx, rows)
      return record ?? null
    })
  }

  charges(institutionId: string): Promise<ChargeRecord[]> {
    return withStaff(this.db, (tx) => chargesOf(tx, institutionId))
  }

  charge(institutionId: string, chargeId: string): Promise<ChargeRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .select()
        .from(charges)
        .where(and(eq(charges.institutionId, institutionId), eq(charges.id, chargeId)))
        .limit(1)
      return row ? chargeRecord(row) : null
    })
  }

  steps(institutionId: string): Promise<ImplantationStepRecord[]> {
    return withStaff(this.db, (tx) => stepsOf(tx, institutionId))
  }

  teacherCounts(institutionId: string): Promise<SchoolTeacherCounts> {
    return withStaff(this.db, (tx) => teacherCountsOf(tx, institutionId))
  }

  seatsUsed(institutionId: string): Promise<number> {
    return withStaff(this.db, (tx) => seatsUsedOf(tx, institutionId))
  }

  expireImportPreviews(before: Date): Promise<number> {
    return withStaff(this.db, (tx) => students.expireImportPreviews(tx, before, null))
  }

  classIds(institutionId: string): Promise<string[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select({ id: classes.id })
        .from(classes)
        .where(eq(classes.institutionId, institutionId))
      return rows.map((row) => row.id)
    })
  }

  classSummaries(institutionId: string): Promise<SchoolAdminClassView[]> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .select({
          id: classes.id,
          schoolYearId: classes.schoolYearId,
          schoolYearLabel: schoolYears.label,
          schoolYearStatus: schoolYears.status,
          name: classes.name,
          grade: classes.grade,
          status: classes.status,
        })
        .from(classes)
        .innerJoin(schoolYears, eq(schoolYears.id, classes.schoolYearId))
        .where(eq(classes.institutionId, institutionId))
        .orderBy(desc(schoolYears.startsOn), asc(classes.name), asc(classes.id))
      const counts = await students.studentsByClassOf(
        tx,
        rows.map((row) => row.id),
      )
      return rows.map((row) => ({ ...row, students: counts.get(row.id) ?? 0 }))
    })
  }

  /**
   * G (revisão): três leituras de conjunto para as escolas pedidas (o contrato que a página mostra,
   * as matrículas ativas e as cobranças em aberto), nunca uma leitura por escola.
   */
  summaries(institutionIds: readonly string[], today: string): Promise<SchoolSummaryRecord[]> {
    const ids = [...new Set(institutionIds)]
    if (!ids.length) return Promise.resolve([])
    return withStaff(this.db, async (tx) => {
      // O em vigor primeiro; sem ele, o rascunho; sem rascunho, o resto. Dentro de cada grupo, o
      // mais novo (a mesma ordem da leitura dos contratos da escola).
      const rank = sql`case when ${inArray(contracts.status, [...SCHOOL_CONTRACT_IN_FORCE_STATUSES])} then 0 when ${contracts.status} = 'rascunho' then 1 else 2 end`
      const current = await tx
        .selectDistinctOn([contracts.institutionId], {
          institutionId: contracts.institutionId,
          status: contracts.status,
          seats: contracts.seats,
        })
        .from(contracts)
        .where(inArray(contracts.institutionId, ids))
        .orderBy(contracts.institutionId, rank, desc(contracts.createdAt), desc(contracts.id))
      const seats = await students.seatsUsedByInstitutionOf(tx, ids)
      const open = await tx
        .select({
          institutionId: charges.institutionId,
          count: sql<number>`count(*)::int`,
          cents: sql<number>`coalesce(sum(${charges.amountCents}), 0)::bigint`.mapWith(Number),
          overdue: sql<number>`count(*) filter (where ${charges.dueOn} < ${today}::date)::int`,
        })
        .from(charges)
        .where(and(inArray(charges.institutionId, ids), eq(charges.status, 'aberta')))
        .groupBy(charges.institutionId)
      const contractOf = new Map(current.map((row) => [row.institutionId, row]))
      const chargesOf = new Map(open.map((row) => [row.institutionId, row]))
      return ids.map((institutionId) => {
        const contract = contractOf.get(institutionId)
        const charge = chargesOf.get(institutionId)
        return {
          institutionId,
          contract: contract ? { status: contract.status, seats: contract.seats } : null,
          seatsUsed: seats.get(institutionId) ?? 0,
          openCharges: Number(charge?.count ?? 0),
          openChargesCents: Number(charge?.cents ?? 0),
          overdueCharges: Number(charge?.overdue ?? 0),
        }
      })
    })
  }

  createContract(input: NewContract): Promise<ContractRecord> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .insert(contracts)
        .values({
          institutionId: input.institutionId,
          seats: input.seats,
          maxTeachers: input.maxTeachers,
          priceBands: input.priceBands,
          implantationCents: input.implantationCents,
          startsOn: input.startsOn,
          endsOn: input.endsOn,
          createdBy: input.createdBy,
        })
        .returning()
      if (!row) throw new Error('Contrato não gravado')
      return contractRecord(row, [])
    })
  }

  changeContract(
    institutionId: string,
    contractId: string,
    expected: readonly SchoolContractStatus[],
    plan: ContractPlan,
  ): Promise<ContractRecord | null> {
    return withConflicts(() =>
      withStaff(this.db, async (tx) => {
        // A linha travada e relida: a regra decide com os valores de agora, e outra mudança do mesmo
        // contrato espera esta terminar. A trava dos professores vem depois (a mesma ordem sempre).
        const locked = await tx
          .select()
          .from(contracts)
          .where(and(eq(contracts.institutionId, institutionId), eq(contracts.id, contractId)))
          .limit(1)
          .for('update')
        const [current] = await contractsWithModules(tx, locked)
        if (!current || !expected.includes(current.status)) return null
        const change = await plan(current, async () => {
          await lockSchoolTeachers(tx, institutionId)
          // E3: as vagas também (ativar uma matrícula ao mesmo tempo espera, e a conta é a de agora).
          await students.lockSchoolSeats(tx, institutionId)
          const seats = await students.seatCountsOf(tx, institutionId)
          return {
            professors: await professorInvitationsTaken(tx, institutionId),
            seatsUsed: seats.used,
            seatsReserved: seats.reserved,
          }
        })
        const rows = await tx
          .update(contracts)
          .set(contractSet(change))
          .where(and(eq(contracts.institutionId, institutionId), eq(contracts.id, contractId)))
          .returning()
        const [record] = await contractsWithModules(tx, rows)
        return record ?? null
      }),
    )
  }

  discardContract(institutionId: string, contractId: string): Promise<boolean> {
    return withStaff(this.db, async (tx) => {
      // A linha travada: ativar ao mesmo tempo espera, e depois não acha mais o rascunho.
      const [row] = await tx
        .select({ status: contracts.status })
        .from(contracts)
        .where(and(eq(contracts.institutionId, institutionId), eq(contracts.id, contractId)))
        .limit(1)
        .for('update')
      if (row?.status !== 'rascunho') return false
      // O rascunho nunca é cobrado; sem esta guarda, a FK em cascata levaria a cobrança junto.
      const [charged] = await tx
        .select({ id: charges.id })
        .from(charges)
        .where(and(eq(charges.institutionId, institutionId), eq(charges.contractId, contractId)))
        .limit(1)
      if (charged) return false
      const rows = await tx
        .delete(contracts)
        .where(and(eq(contracts.institutionId, institutionId), eq(contracts.id, contractId)))
        .returning({ id: contracts.id })
      return rows.length > 0
    })
  }

  setModules(
    institutionId: string,
    contractId: string,
    modules: readonly ContractModuleRecord[],
  ): Promise<ContractModuleRecord[] | null> {
    return withStaff(this.db, async (tx) => {
      const [found] = await tx
        .select({ id: contracts.id })
        .from(contracts)
        .where(and(eq(contracts.institutionId, institutionId), eq(contracts.id, contractId)))
        .limit(1)
      if (!found) return null
      const keep = modules.map((m) => m.module)
      await tx
        .delete(contractModules)
        .where(
          and(
            eq(contractModules.contractId, contractId),
            keep.length ? notInArray(contractModules.module, keep) : undefined,
          ),
        )
      for (const module of modules) {
        await tx
          .insert(contractModules)
          .values({
            contractId,
            institutionId,
            module: module.module,
            allClasses: module.allClasses,
            classIds: [...module.classIds],
            workshopLimits: module.workshopLimits ?? null,
          })
          .onConflictDoUpdate({
            target: [contractModules.contractId, contractModules.module],
            set: {
              allClasses: module.allClasses,
              classIds: [...module.classIds],
              workshopLimits: module.workshopLimits ?? null,
              updatedAt: sql`now()`,
            },
          })
      }
      return (await modulesOf(tx, [contractId])).get(contractId) ?? []
    })
  }

  createCharge(input: NewCharge): Promise<ChargeRecord> {
    return withConflicts(() =>
      withStaff(this.db, async (tx) => {
        const [row] = await tx
          .insert(charges)
          .values({
            institutionId: input.institutionId,
            contractId: input.contractId,
            kind: input.kind,
            month: input.month,
            seats: input.seats,
            amountCents: input.amountCents,
            dueOn: input.dueOn,
            pixText: input.pixText,
            createdBy: input.createdBy,
          })
          .returning()
        if (!row) throw new Error('Cobrança não gravada')
        return chargeRecord(row)
      }),
    )
  }

  changeCharge(
    institutionId: string,
    chargeId: string,
    expected: readonly SchoolChargeStatus[],
    change: ChargeChange,
  ): Promise<ChargeRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(charges)
        .set({
          ...(change.status !== undefined ? { status: change.status } : {}),
          ...(change.pixText !== undefined ? { pixText: change.pixText } : {}),
          ...(change.invoiceStorageKey !== undefined
            ? { invoiceStorageKey: change.invoiceStorageKey }
            : {}),
          ...(change.dueOn !== undefined ? { dueOn: change.dueOn } : {}),
          ...(change.paidAt !== undefined ? { paidAt: change.paidAt } : {}),
          updatedAt: sql`now()`,
        })
        .where(
          and(
            eq(charges.institutionId, institutionId),
            eq(charges.id, chargeId),
            inArray(charges.status, [...expected]),
          ),
        )
        .returning()
      return row ? chargeRecord(row) : null
    })
  }

  createStep(input: NewImplantationStep): Promise<ImplantationStepRecord> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .insert(implantationSteps)
        .values({
          institutionId: input.institutionId,
          contractId: input.contractId,
          kind: input.kind,
          title: input.title,
          detail: input.detail,
          scheduledAt: input.scheduledAt,
          sort: input.sort,
        })
        .returning()
      if (!row) throw new Error('Passo não gravado')
      return stepRecord(row)
    })
  }

  changeStep(
    institutionId: string,
    stepId: string,
    change: ImplantationStepChange,
  ): Promise<ImplantationStepRecord | null> {
    return withStaff(this.db, async (tx) => {
      const [row] = await tx
        .update(implantationSteps)
        .set({
          ...(change.kind !== undefined ? { kind: change.kind } : {}),
          ...(change.title !== undefined ? { title: change.title } : {}),
          ...(change.detail !== undefined ? { detail: change.detail } : {}),
          ...(change.scheduledAt !== undefined ? { scheduledAt: change.scheduledAt } : {}),
          ...(change.doneAt !== undefined ? { doneAt: change.doneAt } : {}),
          ...(change.sort !== undefined ? { sort: change.sort } : {}),
          updatedAt: sql`now()`,
        })
        .where(
          and(eq(implantationSteps.institutionId, institutionId), eq(implantationSteps.id, stepId)),
        )
        .returning()
      return row ? stepRecord(row) : null
    })
  }

  deleteStep(institutionId: string, stepId: string): Promise<boolean> {
    return withStaff(this.db, async (tx) => {
      const rows = await tx
        .delete(implantationSteps)
        .where(
          and(eq(implantationSteps.institutionId, institutionId), eq(implantationSteps.id, stepId)),
        )
        .returning({ id: implantationSteps.id })
      return rows.length > 0
    })
  }
}

/**
 * O que o espaço da escola lê e grava numa transação de `withInstitution`. ⚠️ Sem filtro por
 * `institution_id`: quem filtra é a política de linha (um filtro aqui esconderia uma política
 * furada). A pessoa e o papel são filtros de AUTORIZAÇÃO.
 */
export class DrizzleSchoolTx implements SchoolTenantTx {
  constructor(
    private readonly tx: Transaction,
    private readonly institutionId: string,
  ) {}

  /**
   * O primeiro papel de `roles` (a ordem de preferência) com o convite aceito da pessoa nesta
   * escola; `null` quando nenhum tem.
   */
  async acceptedRole(
    userId: string,
    roles: readonly SchoolStaffRole[],
  ): Promise<SchoolStaffRole | null> {
    if (!roles.length) return null
    const rows = await this.tx
      .selectDistinct({ role: invitations.role })
      .from(invitations)
      .where(
        and(
          eq(invitations.status, 'accepted'),
          eq(invitations.acceptedUserId, userId),
          inArray(invitations.role, [...roles]),
        ),
      )
    const accepted = new Set<string>(rows.map((row) => row.role))
    return roles.find((role) => accepted.has(role)) ?? null
  }

  institution(): Promise<SchoolInstitution | null> {
    return institutionOf(this.tx, null)
  }

  async staffPerson(userId: string): Promise<SchoolStaffPerson | null> {
    const [person] = await this.staffPeople([userId])
    return person ?? null
  }

  async staffPeople(userIds: readonly string[]): Promise<SchoolStaffPerson[]> {
    if (!userIds.length) return []
    const rows = await this.tx
      .select({
        userId: invitations.acceptedUserId,
        name: invitations.acceptedName,
        role: invitations.role,
      })
      .from(invitations)
      .where(
        and(eq(invitations.status, 'accepted'), inArray(invitations.acceptedUserId, [...userIds])),
      )
      .orderBy(desc(invitations.acceptedAt), desc(invitations.id))
    const people = new Map<string, SchoolStaffPerson>()
    for (const row of rows) {
      if (!row.userId) continue
      const person = people.get(row.userId) ?? { userId: row.userId, name: null, roles: [] }
      person.name ??= row.name
      if (!person.roles.includes(row.role)) person.roles.push(row.role)
      people.set(row.userId, person)
    }
    return [...people.values()]
  }

  async contractInForce(): Promise<ContractRecord | null> {
    const rows = await this.tx
      .select()
      .from(contracts)
      .where(inArray(contracts.status, [...SCHOOL_CONTRACT_IN_FORCE_STATUSES]))
      .limit(1)
    const [record] = await contractsWithModules(this.tx, rows)
    return record ?? null
  }

  teacherCounts(): Promise<SchoolTeacherCounts> {
    return teacherCountsOf(this.tx, null)
  }

  charges(): Promise<ChargeRecord[]> {
    return chargesOf(this.tx, null)
  }

  steps(): Promise<ImplantationStepRecord[]> {
    return stepsOf(this.tx, null)
  }

  async years(): Promise<SchoolYearRecord[]> {
    const rows = await this.tx
      .select()
      .from(schoolYears)
      .orderBy(desc(schoolYears.startsOn), desc(schoolYears.id))
    return rows.map(yearRecord)
  }

  async findYear(yearId: string, lock?: SchoolRowLock): Promise<SchoolYearRecord | null> {
    const query = this.tx.select().from(schoolYears).where(eq(schoolYears.id, yearId)).limit(1)
    const [row] = await (lock ? query.for(lock) : query)
    return row ? yearRecord(row) : null
  }

  async createYear(input: NewSchoolYear): Promise<SchoolYearRecord> {
    const [row] = await this.tx
      .insert(schoolYears)
      .values({ institutionId: this.institutionId, ...input })
      .returning()
    if (!row) throw new Error('Ano letivo não gravado')
    return yearRecord(row)
  }

  async updateYear(yearId: string, patch: SchoolYearPatch): Promise<SchoolYearRecord | null> {
    const [row] = await this.tx
      .update(schoolYears)
      .set({ ...patch, updatedAt: sql`now()` })
      .where(eq(schoolYears.id, yearId))
      .returning()
    return row ? yearRecord(row) : null
  }

  private async withTeachers(rows: ClassRow[]): Promise<SchoolClassRecord[]> {
    if (!rows.length) return []
    const teachers = await this.tx
      .select({ classId: classTeachers.classId, userId: classTeachers.userId })
      .from(classTeachers)
      .where(
        inArray(
          classTeachers.classId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(asc(classTeachers.createdAt), asc(classTeachers.userId))
    const byClass = new Map<string, string[]>()
    for (const t of teachers) byClass.set(t.classId, [...(byClass.get(t.classId) ?? []), t.userId])
    return rows.map((row) => classRecord(row, byClass.get(row.id) ?? []))
  }

  async classes(filter: { schoolYearId?: string }): Promise<SchoolClassRecord[]> {
    const rows = await this.tx
      .select()
      .from(classes)
      .where(filter.schoolYearId ? eq(classes.schoolYearId, filter.schoolYearId) : undefined)
      .orderBy(asc(classes.name), asc(classes.id))
    return this.withTeachers(rows)
  }

  async findClass(classId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord | null> {
    const query = this.tx.select().from(classes).where(eq(classes.id, classId)).limit(1)
    const [record] = await this.withTeachers(await (lock ? query.for(lock) : query))
    return record ?? null
  }

  async createClass(input: NewSchoolClass): Promise<SchoolClassRecord> {
    const [row] = await this.tx
      .insert(classes)
      .values({ institutionId: this.institutionId, ...input })
      .returning()
    if (!row) throw new Error('Turma não gravada')
    return classRecord(row, [])
  }

  async updateClass(classId: string, patch: SchoolClassPatch): Promise<SchoolClassRecord | null> {
    const rows = await this.tx
      .update(classes)
      .set({ ...patch, updatedAt: sql`now()` })
      .where(and(eq(classes.id, classId), eq(classes.status, 'ativa')))
      .returning()
    const [record] = await this.withTeachers(rows)
    return record ?? null
  }

  async closeClass(classId: string, at: Date): Promise<SchoolClassRecord | null> {
    const rows = await this.tx
      .update(classes)
      .set({ status: 'encerrada', endedAt: at, updatedAt: sql`now()` })
      .where(and(eq(classes.id, classId), eq(classes.status, 'ativa')))
      .returning()
    const [record] = await this.withTeachers(rows)
    return record ?? null
  }

  async closeClassesOfYear(yearId: string, at: Date): Promise<number> {
    const rows = await this.tx
      .update(classes)
      .set({ status: 'encerrada', endedAt: at, updatedAt: sql`now()` })
      .where(and(eq(classes.schoolYearId, yearId), eq(classes.status, 'ativa')))
      .returning({ id: classes.id })
    return rows.length
  }

  lockTeachers(): Promise<void> {
    return lockSchoolTeachers(this.tx, this.institutionId)
  }

  async delegations(): Promise<EducatorDelegationRecord[]> {
    const rows = await this.tx
      .select()
      .from(educatorDelegations)
      .orderBy(desc(educatorDelegations.createdAt), desc(educatorDelegations.id))
    return rows.map(delegationRecord)
  }

  async lockDelegations(): Promise<void> {
    await this.tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`institutions:delegations:${this.institutionId}`}, 0))`,
    )
  }

  async createDelegation(input: NewEducatorDelegation): Promise<EducatorDelegationRecord> {
    const [row] = await this.tx
      .insert(educatorDelegations)
      .values({
        institutionId: this.institutionId,
        userId: input.userId,
        label: input.label,
        actions: [...input.actions],
        allClasses: input.allClasses,
        classIds: [...input.classIds],
        formats: [...input.formats],
        startsOn: input.startsOn,
        endsOn: input.endsOn,
        createdBy: input.createdBy,
      })
      .returning()
    if (!row) throw new Error('educator_delegations: insert sem linha')
    return delegationRecord(row)
  }

  async offerings(): Promise<WorkshopOfferingRecord[]> {
    const rows = await this.tx
      .select()
      .from(workshopOfferings)
      .orderBy(desc(workshopOfferings.createdAt), desc(workshopOfferings.id))
    return rows.map(offeringRecord)
  }

  async findOffering(id: string): Promise<WorkshopOfferingRecord | null> {
    const [row] = await this.tx
      .select()
      .from(workshopOfferings)
      .where(eq(workshopOfferings.id, id))
      .limit(1)
    return row ? offeringRecord(row) : null
  }

  async createOffering(input: NewWorkshopOffering): Promise<WorkshopOfferingRecord> {
    const [row] = await this.tx
      .insert(workshopOfferings)
      .values({
        institutionId: this.institutionId,
        courseId: input.courseId,
        courseTitle: input.courseTitle,
        format: input.format,
        title: input.title,
        logistics: input.logistics,
        lessons: input.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title })),
        createdBy: input.createdBy,
        updatedBy: input.createdBy,
      })
      .returning()
    if (!row) throw new Error('workshop_offerings: insert sem linha')
    return offeringRecord(row)
  }

  async updateOffering(
    id: string,
    version: number,
    change: WorkshopOfferingChange,
  ): Promise<WorkshopOfferingRecord | null> {
    const [row] = await this.tx
      .update(workshopOfferings)
      .set({
        ...(change.format !== undefined ? { format: change.format } : {}),
        ...(change.title !== undefined ? { title: change.title } : {}),
        ...(change.logistics !== undefined ? { logistics: change.logistics } : {}),
        ...(change.lessons !== undefined
          ? { lessons: change.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title })) }
          : {}),
        ...(change.status !== undefined ? { status: change.status } : {}),
        updatedBy: change.updatedBy,
        version: sql`${workshopOfferings.version} + 1`,
        updatedAt: sql`now()`,
      })
      .where(and(eq(workshopOfferings.id, id), eq(workshopOfferings.version, version)))
      .returning()
    return row ? offeringRecord(row) : null
  }

  async lockSchedules(): Promise<void> {
    await this.tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`institutions:workshop-schedules:${this.institutionId}`}, 0))`,
    )
  }

  async schedules(): Promise<WorkshopScheduleRecord[]> {
    const rows = await this.tx
      .select()
      .from(workshopSchedules)
      .orderBy(desc(workshopSchedules.createdAt), desc(workshopSchedules.id))
    return rows.map(scheduleRecord)
  }

  async findSchedule(id: string): Promise<WorkshopScheduleRecord | null> {
    const [row] = await this.tx
      .select()
      .from(workshopSchedules)
      .where(eq(workshopSchedules.id, id))
      .limit(1)
    return row ? scheduleRecord(row) : null
  }

  async createSchedule(input: NewWorkshopSchedule): Promise<WorkshopScheduleRecord> {
    const starts = input.encounters.map((encounter) => Date.parse(encounter.startsAt))
    const ends = input.encounters.map((encounter) => Date.parse(encounter.endsAt))
    const [row] = await this.tx
      .insert(workshopSchedules)
      .values({
        institutionId: this.institutionId,
        offeringId: input.offeringId,
        offeringVersion: input.offeringVersion,
        offeringTitle: input.offeringTitle,
        format: input.format,
        classId: input.classId,
        conductorUserIds: [...input.conductorUserIds],
        encounters: input.encounters.map((encounter) => ({ ...encounter })),
        startsAt: new Date(Math.min(...starts)),
        endsAt: new Date(Math.max(...ends)),
        version: input.version,
        previousId: input.previousId,
        createdBy: input.createdBy,
        recordingRetentionDays: input.recordingRetentionDays,
      })
      .returning()
    if (!row) throw new Error('workshop_schedules: insert sem linha')
    return scheduleRecord(row)
  }

  async markRescheduled(id: string, replacedById: string): Promise<boolean> {
    const rows = await this.tx
      .update(workshopSchedules)
      .set({ status: 'reagendada', replacedById })
      .where(and(eq(workshopSchedules.id, id), eq(workshopSchedules.status, 'agendada')))
      .returning({ id: workshopSchedules.id })
    return rows.length === 1
  }

  async cancelSchedule(id: string, by: string, at: Date): Promise<WorkshopScheduleRecord | null> {
    const [row] = await this.tx
      .update(workshopSchedules)
      .set({ status: 'cancelada', cancelledAt: at, cancelledBy: by })
      .where(and(eq(workshopSchedules.id, id), eq(workshopSchedules.status, 'agendada')))
      .returning()
    return row ? scheduleRecord(row) : null
  }

  async setMaterialization(
    id: string,
    value: SchoolWorkshopMaterialization,
  ): Promise<WorkshopScheduleRecord | null> {
    const [row] = await this.tx
      .update(workshopSchedules)
      .set({ materialization: value })
      .where(eq(workshopSchedules.id, id))
      .returning()
    return row ? scheduleRecord(row) : null
  }

  async classStudentProfiles(classId: string): Promise<{ profileId: string; name: string }[]> {
    const rows = await this.tx
      .select({ profileId: classEnrollments.profileId, name: learnerRegistrations.fullName })
      .from(classEnrollments)
      .innerJoin(learnerRegistrations, eq(learnerRegistrations.id, classEnrollments.registrationId))
      .where(
        and(
          eq(classEnrollments.classId, classId),
          eq(classEnrollments.status, 'ativa'),
          isNotNull(classEnrollments.profileId),
        ),
      )
      .orderBy(asc(learnerRegistrations.fullName), asc(classEnrollments.id))
    return rows.flatMap((row) =>
      row.profileId ? [{ profileId: row.profileId, name: row.name }] : [],
    )
  }

  async revokeDelegation(
    id: string,
    by: string,
    at: Date,
  ): Promise<EducatorDelegationRecord | null> {
    const [row] = await this.tx
      .update(educatorDelegations)
      .set({ revokedAt: at, revokedBy: by })
      .where(and(eq(educatorDelegations.id, id), isNull(educatorDelegations.revokedAt)))
      .returning()
    return row ? delegationRecord(row) : null
  }

  async teachingProfessors(): Promise<string[]> {
    const rows = await this.tx
      .selectDistinct({ userId: classTeachers.userId })
      .from(classTeachers)
      .innerJoin(
        invitations,
        and(
          eq(invitations.acceptedUserId, classTeachers.userId),
          eq(invitations.status, 'accepted'),
          eq(invitations.role, 'professor'),
        ),
      )
    return rows.map((row) => row.userId)
  }

  async addTeacher(classId: string, userId: string): Promise<void> {
    await this.tx
      .insert(classTeachers)
      .values({ classId, institutionId: this.institutionId, userId })
      .onConflictDoNothing()
  }

  async removeTeacher(classId: string, userId: string): Promise<boolean> {
    const rows = await this.tx
      .delete(classTeachers)
      .where(and(eq(classTeachers.classId, classId), eq(classTeachers.userId, userId)))
      .returning({ userId: classTeachers.userId })
    return rows.length > 0
  }

  async classesTaughtBy(
    userId: string,
  ): Promise<(SchoolClassRecord & { schoolYearLabel: string })[]> {
    const rows = await this.tx
      .select({ row: classes, schoolYearLabel: schoolYears.label })
      .from(classes)
      .innerJoin(classTeachers, eq(classTeachers.classId, classes.id))
      .innerJoin(schoolYears, eq(schoolYears.id, classes.schoolYearId))
      .where(
        and(
          eq(classTeachers.userId, userId),
          eq(classes.status, 'ativa'),
          ne(schoolYears.status, 'encerrado'),
        ),
      )
      .orderBy(desc(schoolYears.startsOn), asc(classes.name), asc(classes.id))
    const records = await this.withTeachers(rows.map((r) => r.row))
    return records.map((record, i) => ({
      ...record,
      schoolYearLabel: rows[i]?.schoolYearLabel ?? '',
    }))
  }

  studentsByClass(classIds: readonly string[]): Promise<Map<string, number>> {
    return students.studentsByClassOf(this.tx, classIds)
  }

  // ── E3: o aluno, a matrícula na turma e a planilha (`school-students.repository.ts`) ──────

  lockSeats(): Promise<void> {
    return students.lockSchoolSeats(this.tx, this.institutionId)
  }

  seatCounts(): Promise<SchoolSeatCounts> {
    return students.seatCountsOf(this.tx, null)
  }

  async activeClassesOfYear(yearId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord[]> {
    const query = this.tx
      .select()
      .from(classes)
      .where(and(eq(classes.schoolYearId, yearId), eq(classes.status, 'ativa')))
      .orderBy(asc(classes.name), asc(classes.id))
    return this.withTeachers(await (lock ? query.for(lock) : query))
  }

  registrationsByKeys(keys: readonly string[]): Promise<LearnerRegistrationRecord[]> {
    return students.registrationsByKeys(this.tx, keys)
  }

  openEnrollments(registrationIds: readonly string[]): Promise<ClassEnrollmentWithClass[]> {
    return students.openEnrollmentsOf(this.tx, registrationIds)
  }

  createRegistration(input: NewLearnerRegistration): Promise<LearnerRegistrationRecord> {
    return students.createRegistration(this.tx, this.institutionId, input)
  }

  updateRegistration(
    id: string,
    patch: LearnerRegistrationPatch,
  ): Promise<LearnerRegistrationRecord | null> {
    return students.updateRegistration(this.tx, id, patch)
  }

  createEnrollment(input: NewClassEnrollment): Promise<ClassEnrollmentRecord> {
    return students.createEnrollment(this.tx, this.institutionId, input)
  }

  findEnrollment(id: string, lock?: SchoolRowLock): Promise<ClassEnrollmentRecord | null> {
    return students.findEnrollment(this.tx, id, lock)
  }

  updateEnrollment(
    id: string,
    expected: readonly SchoolEnrollmentStatus[],
    patch: ClassEnrollmentPatch,
  ): Promise<ClassEnrollmentRecord | null> {
    return students.updateEnrollment(this.tx, id, expected, patch)
  }

  async endEnrollmentsOfYear(yearId: string, at: Date, deleteAfter: string): Promise<number> {
    return students.endEnrollmentsOfYear(this.tx, yearId, at, deleteAfter)
  }

  async archiveIfNoOpenEnrollment(registrationId: string): Promise<void> {
    await students.archiveWithoutOpenEnrollment(this.tx, [registrationId])
  }

  students(filter: SchoolStudentsFilter, page: SchoolStudentsPage): Promise<SchoolStudentRecord[]> {
    return students.studentsOf(this.tx, filter, page)
  }

  async student(registrationId: string): Promise<SchoolStudentRecord | null> {
    const [found] = await students.studentsOf(
      this.tx,
      { registrationId },
      { after: null, limit: 1 },
    )
    return found ?? null
  }

  studentCounts(): Promise<{ solicitada: number; ativa: number; arquivada: number }> {
    return students.studentCountsOf(this.tx)
  }

  createBatch(input: NewImportBatch): Promise<ImportBatchRecord> {
    return students.createBatch(this.tx, this.institutionId, input)
  }

  findBatch(id: string, lock?: SchoolRowLock): Promise<ImportBatchRecord | null> {
    return students.findBatch(this.tx, id, lock)
  }

  updateBatch(id: string, patch: ImportBatchPatch): Promise<ImportBatchRecord | null> {
    return students.updateBatch(this.tx, id, patch)
  }

  expireImportPreviews(before: Date): Promise<number> {
    return students.expireImportPreviews(this.tx, before)
  }

  exportRows(yearId: string): Promise<SchoolExportRow[]> {
    return students.exportRowsOf(this.tx, yearId)
  }
}

/** A porta do espaço de UMA escola: cada `run` é uma transação de `withInstitution`. */
export class DrizzleSchoolTenantRepository implements SchoolTenantRepository {
  constructor(
    private readonly db: Database,
    readonly institutionId: string,
  ) {}

  run<T>(
    member: SchoolMemberRef | null,
    work: (tx: SchoolTenantTx, role: SchoolStaffRole | null) => Promise<T>,
  ): Promise<SchoolRun<T>> {
    return withConflicts(() =>
      withInstitution(this.db, this.institutionId, async (tx): Promise<SchoolRun<T>> => {
        const reads = new DrizzleSchoolTx(tx, this.institutionId)
        if (!member) return { ok: true, value: await work(reads, null) }
        // O convite aceito NA MESMA transação: tirar da equipe vale na hora. Vale o papel mais alto
        // que ainda tem o convite aceito (o vínculo de um papel encerrado não derruba o outro).
        const role = await reads.acceptedRole(member.userId, member.roles)
        if (!role) return { ok: false }
        return { ok: true, value: await work(reads, role) }
      }),
    )
  }
}

/** Fábrica do espaço de cada escola (uma instância por pedido, presa ao id). */
export function schoolTenantFactory(db: Database) {
  return (institutionId: string): SchoolTenantRepository =>
    new DrizzleSchoolTenantRepository(db, institutionId)
}
