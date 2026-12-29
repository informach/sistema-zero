import {
  type InstitutionStaffRole,
  isSchoolContractInForce,
  isSchoolEnrollmentOpen,
  type SchoolAdminClassView,
  type SchoolChargeStatus,
  type SchoolContractStatus,
  type SchoolEnrollmentStatus,
  type SchoolStaffRole,
  type SchoolWorkshopMaterialization,
} from '@sistemazero/core/institutions'
import { SCHOOL_MAX_TEACHERS } from '@sistemazero/core/school-pricing'
import {
  type ChargeChange,
  type ChargeRecord,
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
} from '../../src/domain/school'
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
  strippedImportRow,
} from '../../src/domain/school-students'
import { SCHOOL_CONFLICT_MESSAGES } from '../../src/infrastructure/persistence/drizzle/school.repository'
import type { InMemoryInvitationStore, InMemoryStaffRepository } from './in-memory'

type StoredYear = SchoolYearRecord & { institutionId: string }
type StoredClass = Omit<SchoolClassRecord, 'teacherIds'> & { institutionId: string }
type StoredTeacher = { classId: string; institutionId: string; userId: string; at: number }
type StoredRegistration = LearnerRegistrationRecord & { institutionId: string }
type StoredEnrollment = ClassEnrollmentRecord & { institutionId: string }
type StoredBatch = ImportBatchRecord & { institutionId: string }
type StoredDelegation = EducatorDelegationRecord & { institutionId: string }
type StoredOffering = WorkshopOfferingRecord & { institutionId: string }
type StoredSchedule = WorkshopScheduleRecord & { institutionId: string }

interface SchoolState {
  years: StoredYear[]
  classes: StoredClass[]
  teachers: StoredTeacher[]
  contracts: ContractRecord[]
  charges: ChargeRecord[]
  steps: ImplantationStepRecord[]
  /** E3: o cadastro do aluno, a matrícula na turma e a planilha enviada. */
  registrations: StoredRegistration[]
  enrollments: StoredEnrollment[]
  batches: StoredBatch[]
  /** E-2 das oficinas: as delegações de educador (com as revogadas). */
  delegations: StoredDelegation[]
  /** E-3 das oficinas: as ofertas (com as arquivadas). */
  offerings: StoredOffering[]
  /** E-4 das oficinas: as agendas (com as reagendadas e canceladas). */
  schedules: StoredSchedule[]
}

function conflict(constraint: string): SchoolConflictError {
  return new SchoolConflictError(SCHOOL_CONFLICT_MESSAGES[constraint] ?? constraint)
}

/**
 * O banco da escola em memória (E2), com as regras do Postgres que importam: os únicos (o nome do
 * ano, um ano em andamento, o nome da turma no ano, um contrato em vigor, uma cobrança não
 * cancelada por tipo e mês, uma implantação não cancelada), a FK composta (a turma no ano DA MESMA
 * escola; quem dá aula na turma DA MESMA escola) e o espaço de uma escola sem ver as outras. Cada
 * `run` volta atrás inteiro quando lança (como a transação). Os convites aceitos (quem é da equipe)
 * vêm do `InMemoryInvitationStore`; as vagas usadas, de `seatsUsed`.
 */
export class InMemorySchoolWorld {
  state: SchoolState = {
    years: [],
    classes: [],
    teachers: [],
    contracts: [],
    charges: [],
    steps: [],
    registrations: [],
    enrollments: [],
    batches: [],
    delegations: [],
    offerings: [],
    schedules: [],
  }
  /**
   * Matrículas ativas A MAIS por escola, somadas às de verdade (os testes do E2, de antes da
   * matrícula na turma, contam as vagas por aqui).
   */
  readonly seatsUsed = new Map<string, number>()
  /** Alunos A MAIS por turma, somados às matrículas abertas de verdade (os testes do E2). */
  readonly students = new Map<string, number>()
  /** As travas de linha pedidas (`year:share:<id>`, `class:update:<id>`...), na ordem. */
  readonly locks: string[] = []
  /**
   * Roda antes de a mudança do contrato travar a linha: o teste grava ali o que outra transação
   * gravaria no meio (a corrida entre a leitura do serviço e a gravação).
   */
  beforeContractLock: (() => Promise<void>) | null = null
  /**
   * O relógio do serviço, para a data da planilha enviada (o `created_at` do banco, que é o relógio
   * de agora). Sem ele, a data é a do contador (`now()`).
   */
  clock: (() => Date) | null = null
  private seq = 0
  private tick = 0

  constructor(
    readonly staff: InMemoryStaffRepository,
    readonly invitations: InMemoryInvitationStore,
  ) {
    // O limite de professores do convite passa a ser o do contrato em vigor desta escola.
    invitations.teacherLimit = (institutionId) =>
      this.inForce(institutionId)?.maxTeachers ?? SCHOOL_MAX_TEACHERS
  }

  id(): string {
    this.seq += 1
    return `5c000000-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
  }

  now(): string {
    this.tick += 1
    return new Date(Date.UTC(2026, 11, 1, 12, 0, 0, this.tick)).toISOString()
  }

  inForce(institutionId: string): ContractRecord | null {
    return (
      this.state.contracts.find(
        (c) => c.institutionId === institutionId && isSchoolContractInForce(c.status),
      ) ?? null
    )
  }

  institution(institutionId: string): SchoolInstitution | null {
    const found = this.staff.institutions.get(institutionId)
    return found
      ? {
          id: found.id,
          kind: found.kind,
          name: found.name,
          unitName: found.unitName,
          status: found.status,
        }
      : null
  }

  /** Convites aceitos da escola (quem é da equipe). */
  accepted(institutionId: string) {
    return this.invitations.rows.filter(
      (r) => r.institutionId === institutionId && r.status === 'accepted',
    )
  }

  /** As matrículas ativas (com as a mais) e as solicitadas da escola. */
  seatCounts(institutionId: string): SchoolSeatCounts {
    const own = this.state.enrollments.filter((e) => e.institutionId === institutionId)
    return {
      used:
        own.filter((e) => e.status === 'ativa').length + (this.seatsUsed.get(institutionId) ?? 0),
      reserved: own.filter((e) => e.status === 'solicitada').length,
    }
  }

  /** As matrículas abertas da turma (com os alunos a mais). */
  studentsIn(classId: string): number {
    return (
      this.state.enrollments.filter(
        (e) => e.classId === classId && isSchoolEnrollmentOpen(e.status),
      ).length + (this.students.get(classId) ?? 0)
    )
  }

  teacherCounts(institutionId: string): SchoolTeacherCounts {
    const professors = this.invitations.rows.filter(
      (r) => r.institutionId === institutionId && r.role === 'professor',
    )
    const active = new Set(
      professors.filter((r) => r.status === 'accepted').map((r) => r.acceptedUserId),
    )
    return { active: active.size, invited: professors.filter((r) => r.status === 'pending').length }
  }

  professorsTaken(institutionId: string): number {
    return this.invitations.rows.filter(
      (r) =>
        r.institutionId === institutionId &&
        r.role === 'professor' &&
        (r.status === 'pending' || r.status === 'accepted'),
    ).length
  }

  /** Descarta as prévias criadas antes de `before` e tira os dados dos alunos das linhas. */
  expirePreviews(before: Date, institutionId: string | null): number {
    const stale = this.state.batches.filter(
      (b) =>
        (institutionId === null || b.institutionId === institutionId) &&
        b.status === 'previa' &&
        b.createdAt < before.toISOString(),
    )
    for (const b of stale)
      Object.assign(b, {
        status: 'descartada',
        rows: b.rows.map(strippedImportRow),
        updatedAt: this.now(),
      })
    return stale.length
  }

  /** O que o banco recusaria (os únicos e os CHECKs que importam aqui). */
  check(): void {
    const s = this.state
    const seen = new Set<string>()
    const unique = (key: string, constraint: string) => {
      if (seen.has(key)) throw conflict(constraint)
      seen.add(key)
    }
    for (const y of s.years) unique(`label:${y.institutionId}:${y.label}`, 'school_years_label_uq')
    for (const y of s.years.filter((y) => y.status === 'ativo'))
      unique(`active:${y.institutionId}`, 'school_years_active_uq')
    for (const c of s.classes) unique(`class:${c.schoolYearId}:${c.name}`, 'classes_name_uq')
    for (const c of s.contracts.filter((c) => isSchoolContractInForce(c.status)))
      unique(`force:${c.institutionId}`, 'contracts_in_force_uq')
    for (const c of s.charges.filter((c) => c.status !== 'cancelada'))
      unique(`charge:${c.contractId}:${c.kind}:${c.month}`, 'charges_month_uq')
    for (const c of s.charges.filter((c) => c.kind === 'implantacao' && c.status !== 'cancelada'))
      unique(`impl:${c.contractId}`, 'charges_implantation_uq')
    for (const c of s.classes) {
      const year = s.years.find((y) => y.id === c.schoolYearId)
      if (year?.institutionId !== c.institutionId) throw new Error('FK classes_school_year_fk')
      if (c.zappyRule !== null && !['em1', 'em2', 'em3'].includes(c.grade))
        throw new Error('CHECK classes_zappy_rule_check')
      if (c.capacity < 1 || c.capacity > 40) throw new Error('CHECK classes_capacity_check')
    }
    for (const t of s.teachers) {
      const owner = s.classes.find((c) => c.id === t.classId)
      if (owner?.institutionId !== t.institutionId) throw new Error('FK class_teachers_class_fk')
    }
    // E3: um cadastro por chave na escola; uma matrícula aberta por aluno; as FKs compostas.
    for (const r of s.registrations)
      unique(`reg:${r.institutionId}:${r.stableKey}`, 'learner_registrations_stable_key_uq')
    for (const e of s.enrollments.filter((e) => isSchoolEnrollmentOpen(e.status)))
      unique(`open:${e.institutionId}:${e.registrationId}`, 'class_enrollments_open_uq')
    for (const e of s.enrollments) {
      const owner = s.classes.find((c) => c.id === e.classId)
      if (owner?.institutionId !== e.institutionId) throw new Error('FK class_enrollments_class_fk')
      const reg = s.registrations.find((r) => r.id === e.registrationId)
      if (reg?.institutionId !== e.institutionId)
        throw new Error('FK class_enrollments_registration_fk')
      if ((e.status === 'encerrada') !== (e.endedAt !== null))
        throw new Error('CHECK class_enrollments_ended_at_check')
      if ((e.status === 'encerrada') !== (e.endedReason !== null))
        throw new Error('CHECK class_enrollments_ended_reason_presence_check')
      if (e.deleteAfter !== null && e.status !== 'encerrada')
        throw new Error('CHECK class_enrollments_delete_after_check')
      if (e.status === 'ativa' && e.activatedAt === null)
        throw new Error('CHECK class_enrollments_activated_check')
    }
    for (const b of s.batches)
      if ((b.status === 'aplicada') !== (b.appliedAt !== null))
        throw new Error('CHECK import_batches_applied_check')
    for (const c of s.charges)
      if (c.amountCents <= 0 || c.amountCents > 2_147_483_647)
        throw new Error('integer out of range / CHECK charges_amount_check')
    for (const c of s.contracts) {
      if (c.seats < 20) throw new Error('CHECK contracts_seats_check')
      if (c.implantationCents > 2_147_483_647) throw new Error('integer out of range')
      if (c.endsOn !== null && c.endsOn < c.startsOn) throw new Error('CHECK contracts_dates_check')
    }
  }

  /** Uma transação: volta atrás quando lança; os únicos são conferidos no fim. */
  async transaction<T>(work: () => Promise<T>): Promise<T> {
    const before = structuredClone(this.state)
    try {
      const value = await work()
      this.check()
      return value
    } catch (error) {
      this.state = before
      throw error
    }
  }

  classRecord(row: StoredClass): SchoolClassRecord {
    const { institutionId: _, ...rest } = row
    return {
      ...rest,
      teacherIds: this.state.teachers
        .filter((t) => t.classId === row.id)
        .sort((a, b) => a.at - b.at)
        .map((t) => t.userId),
    }
  }

  tenant(institutionId: string): SchoolTenantRepository {
    return new InMemorySchoolTenant(this, institutionId)
  }

  staffRepository(): InMemorySchoolStaffRepository {
    return new InMemorySchoolStaffRepository(this)
  }
}

class InMemorySchoolTx implements SchoolTenantTx {
  constructor(
    private readonly world: InMemorySchoolWorld,
    private readonly institutionId: string,
  ) {}

  private get s(): SchoolState {
    return this.world.state
  }

  async institution(): Promise<SchoolInstitution | null> {
    return this.world.institution(this.institutionId)
  }

  async staffPerson(userId: string): Promise<SchoolStaffPerson | null> {
    const [person] = await this.staffPeople([userId])
    return person ?? null
  }

  async staffPeople(userIds: readonly string[]): Promise<SchoolStaffPerson[]> {
    const people = new Map<string, SchoolStaffPerson>()
    const rows = this.world
      .accepted(this.institutionId)
      .filter((r) => r.acceptedUserId && userIds.includes(r.acceptedUserId))
      .reverse()
    for (const row of rows) {
      const userId = row.acceptedUserId as string
      const person = people.get(userId) ?? { userId, name: null, roles: [] }
      person.name ??= row.acceptedName
      if (!person.roles.includes(row.role)) person.roles.push(row.role)
      people.set(userId, person)
    }
    return [...people.values()]
  }

  async contractInForce(): Promise<ContractRecord | null> {
    const found = this.world.inForce(this.institutionId)
    return found ? structuredClone(found) : null
  }

  async teacherCounts(): Promise<SchoolTeacherCounts> {
    return this.world.teacherCounts(this.institutionId)
  }

  async charges(): Promise<ChargeRecord[]> {
    return this.s.charges
      .filter((c) => c.institutionId === this.institutionId)
      .sort((a, b) => b.month.localeCompare(a.month) || b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({ ...c }))
  }

  async steps(): Promise<ImplantationStepRecord[]> {
    return this.s.steps
      .filter((c) => c.institutionId === this.institutionId)
      .sort((a, b) => a.sort - b.sort || a.createdAt.localeCompare(b.createdAt))
      .map((c) => ({ ...c }))
  }

  private ownYears(): StoredYear[] {
    return this.s.years.filter((y) => y.institutionId === this.institutionId)
  }

  private ownClasses(): StoredClass[] {
    return this.s.classes.filter((c) => c.institutionId === this.institutionId)
  }

  async years(): Promise<SchoolYearRecord[]> {
    return this.ownYears()
      .sort((a, b) => b.startsOn.localeCompare(a.startsOn))
      .map(({ institutionId: _, ...y }) => ({ ...y }))
  }

  async findYear(yearId: string, lock?: SchoolRowLock): Promise<SchoolYearRecord | null> {
    if (lock) this.world.locks.push(`year:${lock}:${yearId}`)
    const found = this.ownYears().find((y) => y.id === yearId)
    if (!found) return null
    const { institutionId: _, ...y } = found
    return { ...y }
  }

  async createYear(input: NewSchoolYear): Promise<SchoolYearRecord> {
    const at = this.world.now()
    const row: StoredYear = {
      id: this.world.id(),
      institutionId: this.institutionId,
      ...input,
      createdAt: at,
      updatedAt: at,
    }
    this.s.years.push(row)
    const { institutionId: _, ...y } = row
    return { ...y }
  }

  async updateYear(yearId: string, patch: SchoolYearPatch): Promise<SchoolYearRecord | null> {
    const row = this.ownYears().find((y) => y.id === yearId)
    if (!row) return null
    Object.assign(row, patch, { updatedAt: this.world.now() })
    const { institutionId: _, ...y } = row
    return { ...y }
  }

  async classes(filter: { schoolYearId?: string }): Promise<SchoolClassRecord[]> {
    return this.ownClasses()
      .filter((c) => !filter.schoolYearId || c.schoolYearId === filter.schoolYearId)
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => this.world.classRecord(c))
  }

  async findClass(classId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord | null> {
    if (lock) this.world.locks.push(`class:${lock}:${classId}`)
    const found = this.ownClasses().find((c) => c.id === classId)
    return found ? this.world.classRecord(found) : null
  }

  async createClass(input: NewSchoolClass): Promise<SchoolClassRecord> {
    const at = this.world.now()
    const row: StoredClass = {
      id: this.world.id(),
      institutionId: this.institutionId,
      ...input,
      multiplayerEnabled: false,
      status: 'ativa',
      endedAt: null,
      createdAt: at,
      updatedAt: at,
    }
    this.s.classes.push(row)
    return this.world.classRecord(row)
  }

  async updateClass(classId: string, patch: SchoolClassPatch): Promise<SchoolClassRecord | null> {
    const row = this.ownClasses().find((c) => c.id === classId && c.status === 'ativa')
    if (!row) return null
    Object.assign(row, patch, { updatedAt: this.world.now() })
    return this.world.classRecord(row)
  }

  async closeClass(classId: string, at: Date): Promise<SchoolClassRecord | null> {
    const row = this.ownClasses().find((c) => c.id === classId && c.status === 'ativa')
    if (!row) return null
    Object.assign(row, {
      status: 'encerrada',
      endedAt: at.toISOString(),
      updatedAt: this.world.now(),
    })
    return this.world.classRecord(row)
  }

  async closeClassesOfYear(yearId: string, at: Date): Promise<number> {
    const rows = this.ownClasses().filter((c) => c.schoolYearId === yearId && c.status === 'ativa')
    for (const row of rows) Object.assign(row, { status: 'encerrada', endedAt: at.toISOString() })
    return rows.length
  }

  async lockTeachers(): Promise<void> {}

  async delegations(): Promise<EducatorDelegationRecord[]> {
    return this.s.delegations
      .filter((d) => d.institutionId === this.institutionId)
      .map(({ institutionId: _, ...record }) => structuredClone(record))
      .reverse()
  }

  async lockDelegations(): Promise<void> {}

  async createDelegation(input: NewEducatorDelegation): Promise<EducatorDelegationRecord> {
    // O único parcial do banco: uma delegação em aberto por pessoa na escola.
    if (
      this.s.delegations.some(
        (d) => d.institutionId === this.institutionId && d.userId === input.userId && !d.revokedAt,
      )
    )
      throw conflict('educator_delegations_open_uq')
    const record: EducatorDelegationRecord = {
      id: crypto.randomUUID(),
      userId: input.userId,
      label: input.label,
      actions: [...input.actions],
      allClasses: input.allClasses,
      classIds: [...input.classIds],
      formats: [...input.formats],
      startsOn: input.startsOn,
      endsOn: input.endsOn,
      createdBy: input.createdBy,
      createdAt: new Date().toISOString(),
      revokedAt: null,
      revokedBy: null,
    }
    this.s.delegations.push({ ...record, institutionId: this.institutionId })
    return structuredClone(record)
  }

  async offerings(): Promise<WorkshopOfferingRecord[]> {
    return this.s.offerings
      .filter((o) => o.institutionId === this.institutionId)
      .map(({ institutionId: _, ...record }) => structuredClone(record))
      .reverse()
  }

  async findOffering(id: string): Promise<WorkshopOfferingRecord | null> {
    const row = this.s.offerings.find((o) => o.institutionId === this.institutionId && o.id === id)
    if (!row) return null
    const { institutionId: _, ...record } = row
    return structuredClone(record)
  }

  async createOffering(input: NewWorkshopOffering): Promise<WorkshopOfferingRecord> {
    const at = new Date().toISOString()
    const record: WorkshopOfferingRecord = {
      id: crypto.randomUUID(),
      courseId: input.courseId,
      courseTitle: input.courseTitle,
      format: input.format,
      title: input.title,
      logistics: input.logistics,
      lessons: structuredClone(input.lessons),
      version: 1,
      status: 'ativa',
      createdBy: input.createdBy,
      updatedBy: input.createdBy,
      createdAt: at,
      updatedAt: at,
    }
    this.s.offerings.push({ ...record, institutionId: this.institutionId })
    return structuredClone(record)
  }

  async updateOffering(
    id: string,
    version: number,
    change: WorkshopOfferingChange,
  ): Promise<WorkshopOfferingRecord | null> {
    const row = this.s.offerings.find(
      (o) => o.institutionId === this.institutionId && o.id === id && o.version === version,
    )
    if (!row) return null
    const { updatedBy, ...rest } = change
    Object.assign(row, structuredClone(rest), {
      updatedBy,
      version: row.version + 1,
      updatedAt: new Date().toISOString(),
    })
    const { institutionId: _, ...record } = row
    return structuredClone(record)
  }

  async lockSchedules(): Promise<void> {}

  async schedules(): Promise<WorkshopScheduleRecord[]> {
    return this.s.schedules
      .filter((row) => row.institutionId === this.institutionId)
      .map(({ institutionId: _, ...record }) => structuredClone(record))
      .reverse()
  }

  async findSchedule(id: string): Promise<WorkshopScheduleRecord | null> {
    const row = this.s.schedules.find((s) => s.institutionId === this.institutionId && s.id === id)
    if (!row) return null
    const { institutionId: _, ...record } = row
    return structuredClone(record)
  }

  async createSchedule(input: NewWorkshopSchedule): Promise<WorkshopScheduleRecord> {
    // As FKs compostas: a oferta e a turma DA MESMA escola.
    if (
      !this.s.offerings.some(
        (o) => o.institutionId === this.institutionId && o.id === input.offeringId,
      ) ||
      !this.s.classes.some((c) => c.institutionId === this.institutionId && c.id === input.classId)
    )
      throw new Error('workshop_schedules: oferta ou turma de outra escola')
    const record: WorkshopScheduleRecord = {
      ...structuredClone(input),
      id: crypto.randomUUID(),
      status: 'agendada',
      replacedById: null,
      createdAt: new Date().toISOString(),
      cancelledAt: null,
      materialization: null,
    }
    this.s.schedules.push({ ...record, institutionId: this.institutionId })
    return structuredClone(record)
  }

  async markRescheduled(id: string, replacedById: string): Promise<boolean> {
    const row = this.s.schedules.find(
      (s) => s.institutionId === this.institutionId && s.id === id && s.status === 'agendada',
    )
    if (!row) return false
    Object.assign(row, { status: 'reagendada', replacedById })
    return true
  }

  async setMaterialization(
    id: string,
    value: SchoolWorkshopMaterialization,
  ): Promise<WorkshopScheduleRecord | null> {
    const row = this.s.schedules.find((s) => s.institutionId === this.institutionId && s.id === id)
    if (!row) return null
    row.materialization = structuredClone(value)
    const { institutionId: _, ...record } = row
    return structuredClone(record)
  }

  async classStudentProfiles(classId: string): Promise<{ profileId: string; name: string }[]> {
    return this.s.enrollments
      .filter(
        (e) =>
          e.institutionId === this.institutionId &&
          e.classId === classId &&
          e.status === 'ativa' &&
          e.profileId,
      )
      .map((e) => ({
        profileId: e.profileId as string,
        name: this.s.registrations.find((r) => r.id === e.registrationId)?.fullName ?? '',
      }))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }

  async cancelSchedule(id: string, _by: string, at: Date): Promise<WorkshopScheduleRecord | null> {
    const row = this.s.schedules.find(
      (s) => s.institutionId === this.institutionId && s.id === id && s.status === 'agendada',
    )
    if (!row) return null
    Object.assign(row, { status: 'cancelada', cancelledAt: at.toISOString() })
    const { institutionId: _, ...record } = row
    return structuredClone(record)
  }

  async revokeDelegation(
    id: string,
    by: string,
    at: Date,
  ): Promise<EducatorDelegationRecord | null> {
    const row = this.s.delegations.find(
      (d) => d.institutionId === this.institutionId && d.id === id && !d.revokedAt,
    )
    if (!row) return null
    Object.assign(row, { revokedAt: at.toISOString(), revokedBy: by })
    const { institutionId: _, ...record } = row
    return structuredClone(record)
  }

  async teachingProfessors(): Promise<string[]> {
    const professors = new Set(
      this.world
        .accepted(this.institutionId)
        .filter((r) => r.role === 'professor')
        .map((r) => r.acceptedUserId),
    )
    return [
      ...new Set(
        this.s.teachers
          .filter((t) => t.institutionId === this.institutionId && professors.has(t.userId))
          .map((t) => t.userId),
      ),
    ]
  }

  async addTeacher(classId: string, userId: string): Promise<void> {
    if (this.s.teachers.some((t) => t.classId === classId && t.userId === userId)) return
    this.s.teachers.push({
      classId,
      institutionId: this.institutionId,
      userId,
      at: this.s.teachers.length,
    })
  }

  async removeTeacher(classId: string, userId: string): Promise<boolean> {
    const before = this.s.teachers.length
    this.world.state.teachers = this.s.teachers.filter(
      (t) =>
        !(t.institutionId === this.institutionId && t.classId === classId && t.userId === userId),
    )
    return this.s.teachers.length < before
  }

  async classesTaughtBy(
    userId: string,
  ): Promise<(SchoolClassRecord & { schoolYearLabel: string })[]> {
    const mine = new Set(
      this.s.teachers
        .filter((t) => t.institutionId === this.institutionId && t.userId === userId)
        .map((t) => t.classId),
    )
    return this.ownClasses()
      .filter((c) => mine.has(c.id) && c.status === 'ativa')
      .flatMap((c) => {
        const year = this.ownYears().find((y) => y.id === c.schoolYearId)
        if (!year || year.status === 'encerrado') return []
        return [{ ...this.world.classRecord(c), schoolYearLabel: year.label }]
      })
  }

  async studentsByClass(classIds: readonly string[]): Promise<Map<string, number>> {
    const out = new Map<string, number>()
    for (const classId of classIds) {
      if (!this.ownClasses().some((c) => c.id === classId)) continue
      const n = this.world.studentsIn(classId)
      if (n > 0) out.set(classId, n)
    }
    return out
  }

  // ── E3: o aluno, a matrícula na turma e a planilha ────────────────────────────────────────

  private ownRegistrations(): StoredRegistration[] {
    return this.s.registrations.filter((r) => r.institutionId === this.institutionId)
  }

  private ownEnrollments(): StoredEnrollment[] {
    return this.s.enrollments.filter((e) => e.institutionId === this.institutionId)
  }

  private withClass(e: StoredEnrollment): ClassEnrollmentWithClass {
    const { institutionId: _, ...rest } = e
    const owner = this.ownClasses().find((c) => c.id === e.classId)
    return { ...rest, className: owner?.name ?? '', schoolYearId: owner?.schoolYearId ?? '' }
  }

  async lockSeats(): Promise<void> {
    this.world.locks.push('seats')
  }

  async seatCounts(): Promise<SchoolSeatCounts> {
    return this.world.seatCounts(this.institutionId)
  }

  async activeClassesOfYear(yearId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord[]> {
    if (lock) this.world.locks.push(`classes:${lock}:${yearId}`)
    return this.ownClasses()
      .filter((c) => c.schoolYearId === yearId && c.status === 'ativa')
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((c) => this.world.classRecord(c))
  }

  async registrationsByKeys(keys: readonly string[]): Promise<LearnerRegistrationRecord[]> {
    return this.ownRegistrations()
      .filter((r) => keys.includes(r.stableKey) || keys.includes(r.nameKey))
      .map(({ institutionId: _, ...r }) => ({ ...r }))
  }

  async openEnrollments(registrationIds: readonly string[]): Promise<ClassEnrollmentWithClass[]> {
    return this.ownEnrollments()
      .filter((e) => registrationIds.includes(e.registrationId) && isSchoolEnrollmentOpen(e.status))
      .map((e) => this.withClass(e))
  }

  async createRegistration(input: NewLearnerRegistration): Promise<LearnerRegistrationRecord> {
    const at = this.world.now()
    const row: StoredRegistration = {
      id: this.world.id(),
      institutionId: this.institutionId,
      ...input,
      createdAt: at,
      updatedAt: at,
    }
    this.s.registrations.push(row)
    const { institutionId: _, ...r } = row
    return { ...r }
  }

  async updateRegistration(
    id: string,
    patch: LearnerRegistrationPatch,
  ): Promise<LearnerRegistrationRecord | null> {
    const row = this.ownRegistrations().find((r) => r.id === id)
    if (!row) return null
    Object.assign(row, patch, { updatedAt: this.world.now() })
    const { institutionId: _, ...r } = row
    return { ...r }
  }

  async createEnrollment(input: NewClassEnrollment): Promise<ClassEnrollmentRecord> {
    const at = this.world.now()
    const row: StoredEnrollment = {
      id: this.world.id(),
      institutionId: this.institutionId,
      classId: input.classId,
      registrationId: input.registrationId,
      profileId: input.profileId,
      status: input.status,
      startedAt: at,
      activatedAt: input.activatedAt?.toISOString() ?? null,
      endedAt: null,
      endedReason: null,
      deleteAfter: null,
      createdAt: at,
      updatedAt: at,
    }
    this.s.enrollments.push(row)
    const { institutionId: _, ...e } = row
    return { ...e }
  }

  async findEnrollment(id: string, lock?: SchoolRowLock): Promise<ClassEnrollmentRecord | null> {
    if (lock) this.world.locks.push(`enrollment:${lock}:${id}`)
    const found = this.ownEnrollments().find((e) => e.id === id)
    if (!found) return null
    const { institutionId: _, ...e } = found
    return { ...e }
  }

  async updateEnrollment(
    id: string,
    expected: readonly SchoolEnrollmentStatus[],
    patch: ClassEnrollmentPatch,
  ): Promise<ClassEnrollmentRecord | null> {
    const row = this.ownEnrollments().find((e) => e.id === id && expected.includes(e.status))
    if (!row) return null
    const { activatedAt, endedAt, ...rest } = patch
    Object.assign(row, rest, { updatedAt: this.world.now() })
    if (activatedAt !== undefined) row.activatedAt = activatedAt?.toISOString() ?? null
    if (endedAt !== undefined) row.endedAt = endedAt?.toISOString() ?? null
    const { institutionId: _, ...e } = row
    return { ...e }
  }

  async endEnrollmentsOfYear(yearId: string, at: Date, deleteAfter: string): Promise<number> {
    const ofYear = new Set(
      this.ownClasses()
        .filter((c) => c.schoolYearId === yearId)
        .map((c) => c.id),
    )
    const rows = this.ownEnrollments().filter(
      (e) => ofYear.has(e.classId) && isSchoolEnrollmentOpen(e.status),
    )
    for (const row of rows)
      Object.assign(row, {
        status: 'encerrada',
        endedAt: at.toISOString(),
        endedReason: 'fim_do_ano',
        deleteAfter,
        updatedAt: this.world.now(),
      })
    for (const row of rows) await this.archiveIfNoOpenEnrollment(row.registrationId)
    return rows.length
  }

  async archiveIfNoOpenEnrollment(registrationId: string): Promise<void> {
    const open = this.ownEnrollments().some(
      (e) => e.registrationId === registrationId && isSchoolEnrollmentOpen(e.status),
    )
    const row = this.ownRegistrations().find((r) => r.id === registrationId)
    if (row && !open && row.status !== 'arquivada')
      Object.assign(row, { status: 'arquivada', updatedAt: this.world.now() })
  }

  /** A matrícula de agora: a aberta ou, sem ela, a mais nova. */
  private current(registrationId: string): StoredEnrollment | null {
    const mine = this.ownEnrollments().filter((e) => e.registrationId === registrationId)
    return (
      mine.find((e) => isSchoolEnrollmentOpen(e.status)) ??
      mine.sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ??
      null
    )
  }

  private studentRecord(row: StoredRegistration): SchoolStudentRecord {
    const { institutionId: _, ...registration } = row
    const current = this.current(row.id)
    return {
      registration: { ...registration },
      enrollment: current ? this.withClass(current) : null,
    }
  }

  async students(
    filter: SchoolStudentsFilter,
    page: SchoolStudentsPage,
  ): Promise<SchoolStudentRecord[]> {
    // A ordem do banco: o nome e, no empate, o id; a página começa depois do último da anterior.
    const order = (a: { fullName: string; id: string }, b: { fullName: string; id: string }) =>
      a.fullName.localeCompare(b.fullName) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    const { after } = page
    return this.ownRegistrations()
      .map((r) => this.studentRecord(r))
      .filter(({ enrollment, registration }) => {
        if (!enrollment) return false
        if (after && order(registration, after) <= 0) return false
        if (filter.classId && enrollment.classId !== filter.classId) return false
        if (filter.enrollmentIds && !filter.enrollmentIds.includes(enrollment.id)) return false
        return filter.status
          ? enrollment.status === filter.status
          : isSchoolEnrollmentOpen(enrollment.status)
      })
      .sort((a, b) => order(a.registration, b.registration))
      .slice(0, page.limit)
  }

  async student(registrationId: string): Promise<SchoolStudentRecord | null> {
    const row = this.ownRegistrations().find((r) => r.id === registrationId)
    return row ? this.studentRecord(row) : null
  }

  async studentCounts(): Promise<{ solicitada: number; ativa: number; arquivada: number }> {
    const own = this.ownEnrollments()
    return {
      solicitada: own.filter((e) => e.status === 'solicitada').length,
      ativa: own.filter((e) => e.status === 'ativa').length,
      arquivada: this.ownRegistrations().filter((r) => r.status === 'arquivada').length,
    }
  }

  async createBatch(input: NewImportBatch): Promise<ImportBatchRecord> {
    const at = this.world.clock?.().toISOString() ?? this.world.now()
    const row: StoredBatch = {
      id: this.world.id(),
      institutionId: this.institutionId,
      ...structuredClone(input),
      status: 'previa',
      createdAt: at,
      updatedAt: at,
      appliedAt: null,
    }
    this.s.batches.push(row)
    const { institutionId: _, ...b } = row
    return structuredClone(b)
  }

  async findBatch(id: string, lock?: SchoolRowLock): Promise<ImportBatchRecord | null> {
    if (lock) this.world.locks.push(`batch:${lock}:${id}`)
    const found = this.s.batches.find((b) => b.institutionId === this.institutionId && b.id === id)
    if (!found) return null
    const { institutionId: _, ...b } = found
    return structuredClone(b)
  }

  async updateBatch(id: string, patch: ImportBatchPatch): Promise<ImportBatchRecord | null> {
    const row = this.s.batches.find((b) => b.institutionId === this.institutionId && b.id === id)
    if (!row) return null
    const { appliedAt, ...rest } = patch
    Object.assign(row, structuredClone(rest), { updatedAt: this.world.now() })
    if (appliedAt !== undefined) row.appliedAt = appliedAt?.toISOString() ?? null
    const { institutionId: _, ...b } = row
    return structuredClone(b)
  }

  async expireImportPreviews(before: Date): Promise<number> {
    this.world.locks.push('previews:expire')
    return this.world.expirePreviews(before, this.institutionId)
  }

  async exportRows(yearId: string): Promise<SchoolExportRow[]> {
    const ofYear = this.ownClasses().filter((c) => c.schoolYearId === yearId)
    return this.ownEnrollments()
      .flatMap((e) => {
        const owner = ofYear.find((c) => c.id === e.classId)
        const reg = this.ownRegistrations().find((r) => r.id === e.registrationId)
        if (!owner || !reg) return []
        return [
          {
            className: owner.name,
            fullName: reg.fullName,
            birthDate: reg.birthDate,
            guardianEmail: reg.guardianEmail,
            status: e.status,
            startedAt: e.startedAt,
            activatedAt: e.activatedAt,
            endedAt: e.endedAt,
            endedReason: e.endedReason,
            deleteAfter: e.deleteAfter,
          },
        ]
      })
      .sort(
        (a, b) =>
          a.className.localeCompare(b.className) ||
          a.fullName.localeCompare(b.fullName) ||
          a.startedAt.localeCompare(b.startedAt),
      )
  }
}

class InMemorySchoolTenant implements SchoolTenantRepository {
  constructor(
    private readonly world: InMemorySchoolWorld,
    readonly institutionId: string,
  ) {}

  run<T>(
    member: SchoolMemberRef | null,
    work: (tx: SchoolTenantTx, role: SchoolStaffRole | null) => Promise<T>,
  ): Promise<SchoolRun<T>> {
    return this.world.transaction(async (): Promise<SchoolRun<T>> => {
      const tx = new InMemorySchoolTx(this.world, this.institutionId)
      if (!member) return { ok: true, value: await work(tx, null) }
      // Como o banco: vale o primeiro papel pedido que ainda tem o convite aceito.
      const accepted = this.world
        .accepted(this.institutionId)
        .filter((r) => r.acceptedUserId === member.userId)
      const role = member.roles.find((wanted) => accepted.some((r) => r.role === wanted)) ?? null
      if (!role) return { ok: false }
      return { ok: true, value: await work(tx, role) }
    })
  }
}

/** A porta da equipe em memória (filtra pela escola pedida, como a do banco). */
export class InMemorySchoolStaffRepository implements SchoolStaffRepository {
  /** Quantas vezes a lista pediu os números (uma leitura de conjunto por lista, nunca por escola). */
  summaryReads = 0

  constructor(private readonly world: InMemorySchoolWorld) {}

  private get s(): SchoolState {
    return this.world.state
  }

  async institution(institutionId: string): Promise<SchoolInstitution | null> {
    return this.world.institution(institutionId)
  }

  async contracts(institutionId: string): Promise<ContractRecord[]> {
    return this.s.contracts
      .filter((c) => c.institutionId === institutionId)
      .slice()
      .reverse()
      .map((c) => structuredClone(c))
  }

  async contract(institutionId: string, contractId: string): Promise<ContractRecord | null> {
    const found = this.s.contracts.find(
      (c) => c.institutionId === institutionId && c.id === contractId,
    )
    return found ? structuredClone(found) : null
  }

  async charges(institutionId: string): Promise<ChargeRecord[]> {
    return this.s.charges
      .filter((c) => c.institutionId === institutionId)
      .sort((a, b) => b.month.localeCompare(a.month) || b.createdAt.localeCompare(a.createdAt))
      .map((c) => ({ ...c }))
  }

  async charge(institutionId: string, chargeId: string): Promise<ChargeRecord | null> {
    const found = this.s.charges.find((c) => c.institutionId === institutionId && c.id === chargeId)
    return found ? { ...found } : null
  }

  async steps(institutionId: string): Promise<ImplantationStepRecord[]> {
    return this.s.steps
      .filter((c) => c.institutionId === institutionId)
      .sort((a, b) => a.sort - b.sort || a.createdAt.localeCompare(b.createdAt))
      .map((c) => ({ ...c }))
  }

  async teacherCounts(institutionId: string): Promise<SchoolTeacherCounts> {
    return this.world.teacherCounts(institutionId)
  }

  async expireImportPreviews(before: Date): Promise<number> {
    return this.world.transaction(async () => this.world.expirePreviews(before, null))
  }

  async seatsUsed(institutionId: string): Promise<number> {
    return this.world.seatCounts(institutionId).used
  }

  async classIds(institutionId: string): Promise<string[]> {
    return this.s.classes.filter((c) => c.institutionId === institutionId).map((c) => c.id)
  }

  async classSummaries(institutionId: string): Promise<SchoolAdminClassView[]> {
    const out: (SchoolAdminClassView & { startsOn: string })[] = []
    for (const c of this.s.classes.filter((row) => row.institutionId === institutionId)) {
      const year = this.s.years.find((y) => y.id === c.schoolYearId)
      if (!year) continue
      out.push({
        id: c.id,
        schoolYearId: c.schoolYearId,
        schoolYearLabel: year.label,
        schoolYearStatus: year.status,
        name: c.name,
        grade: c.grade,
        status: c.status,
        students: this.world.studentsIn(c.id),
        startsOn: year.startsOn,
      })
    }
    return out
      .sort(
        (a, b) =>
          b.startsOn.localeCompare(a.startsOn) ||
          a.name.localeCompare(b.name) ||
          a.id.localeCompare(b.id),
      )
      .map(({ startsOn: _, ...view }) => view)
  }

  async summaries(
    institutionIds: readonly string[],
    today: string,
  ): Promise<SchoolSummaryRecord[]> {
    this.summaryReads += 1
    return [...new Set(institutionIds)].map((institutionId) => {
      const own = this.s.contracts.filter((c) => c.institutionId === institutionId).reverse()
      const contract =
        own.find((c) => isSchoolContractInForce(c.status)) ??
        own.find((c) => c.status === 'rascunho') ??
        own[0] ??
        null
      const open = this.s.charges.filter(
        (c) => c.institutionId === institutionId && c.status === 'aberta',
      )
      return {
        institutionId,
        contract: contract ? { status: contract.status, seats: contract.seats } : null,
        seatsUsed: this.world.seatCounts(institutionId).used,
        openCharges: open.length,
        openChargesCents: open.reduce((sum, c) => sum + c.amountCents, 0),
        overdueCharges: open.filter((c) => c.dueOn < today).length,
      }
    })
  }

  async createContract(input: NewContract): Promise<ContractRecord> {
    return this.world.transaction(async () => {
      const at = this.world.now()
      const record: ContractRecord = {
        id: this.world.id(),
        status: 'rascunho',
        noticeOn: null,
        ...structuredClone(input),
        createdAt: at,
        updatedAt: at,
        modules: [],
      }
      this.s.contracts.push(record)
      return structuredClone(record)
    })
  }

  async changeContract(
    institutionId: string,
    contractId: string,
    expected: readonly SchoolContractStatus[],
    plan: ContractPlan,
  ): Promise<ContractRecord | null> {
    // A mudança que outra transação gravou antes de esta travar a linha (a corrida dos testes).
    await this.world.beforeContractLock?.()
    return this.world.transaction(async () => {
      const found = this.s.contracts.find(
        (c) => c.institutionId === institutionId && c.id === contractId,
      )
      if (!found || !expected.includes(found.status)) return null
      const change = await plan(structuredClone(found), async () => {
        const seats = this.world.seatCounts(institutionId)
        return {
          professors: this.world.professorsTaken(institutionId),
          seatsUsed: seats.used,
          seatsReserved: seats.reserved,
        }
      })
      Object.assign(found, structuredClone(change), { updatedAt: this.world.now() })
      return structuredClone(found)
    })
  }

  async discardContract(institutionId: string, contractId: string): Promise<boolean> {
    return this.world.transaction(async () => {
      const found = this.s.contracts.find(
        (c) => c.institutionId === institutionId && c.id === contractId,
      )
      if (found?.status !== 'rascunho') return false
      if (this.s.charges.some((c) => c.contractId === contractId)) return false
      // A FK em cascata: as bibliotecas (no próprio registro) e os passos vão junto.
      this.world.state.contracts = this.s.contracts.filter((c) => c.id !== contractId)
      this.world.state.steps = this.s.steps.filter((s) => s.contractId !== contractId)
      return true
    })
  }

  async setModules(
    institutionId: string,
    contractId: string,
    modules: readonly ContractModuleRecord[],
  ): Promise<ContractModuleRecord[] | null> {
    const found = this.s.contracts.find(
      (c) => c.institutionId === institutionId && c.id === contractId,
    )
    if (!found) return null
    found.modules = structuredClone([...modules])
    return structuredClone(found.modules)
  }

  async createCharge(input: NewCharge): Promise<ChargeRecord> {
    return this.world.transaction(async () => {
      const at = this.world.now()
      const record: ChargeRecord = {
        id: this.world.id(),
        ...input,
        status: 'aberta',
        invoiceStorageKey: null,
        paidAt: null,
        createdAt: at,
        updatedAt: at,
      }
      this.s.charges.push(record)
      return { ...record }
    })
  }

  async changeCharge(
    institutionId: string,
    chargeId: string,
    expected: readonly SchoolChargeStatus[],
    change: ChargeChange,
  ): Promise<ChargeRecord | null> {
    return this.world.transaction(async () => {
      const found = this.s.charges.find(
        (c) => c.institutionId === institutionId && c.id === chargeId,
      )
      if (!found || !expected.includes(found.status)) return null
      const { paidAt, ...rest } = change
      Object.assign(found, rest, { updatedAt: this.world.now() })
      if (paidAt !== undefined) found.paidAt = paidAt ? paidAt.toISOString() : null
      return { ...found }
    })
  }

  async createStep(input: NewImplantationStep): Promise<ImplantationStepRecord> {
    const at = this.world.now()
    const record: ImplantationStepRecord = {
      id: this.world.id(),
      ...input,
      scheduledAt: input.scheduledAt?.toISOString() ?? null,
      doneAt: null,
      createdAt: at,
      updatedAt: at,
    }
    this.s.steps.push(record)
    return { ...record }
  }

  async changeStep(
    institutionId: string,
    stepId: string,
    change: ImplantationStepChange,
  ): Promise<ImplantationStepRecord | null> {
    const found = this.s.steps.find((c) => c.institutionId === institutionId && c.id === stepId)
    if (!found) return null
    const { scheduledAt, doneAt, ...rest } = change
    Object.assign(found, rest, { updatedAt: this.world.now() })
    if (scheduledAt !== undefined) found.scheduledAt = scheduledAt?.toISOString() ?? null
    if (doneAt !== undefined) found.doneAt = doneAt?.toISOString() ?? null
    return { ...found }
  }

  async deleteStep(institutionId: string, stepId: string): Promise<boolean> {
    const before = this.s.steps.length
    this.world.state.steps = this.s.steps.filter(
      (c) => !(c.institutionId === institutionId && c.id === stepId),
    )
    return this.s.steps.length < before
  }
}

/** Uma pessoa da equipe com o convite aceito, gravada direto na loja (sem o auth). */
export function acceptedStaff(
  store: InMemoryInvitationStore,
  institutionId: string,
  person: { userId: string; email: string; name: string; role: InstitutionStaffRole },
): void {
  const id = store.id()
  store.rows.push({
    id,
    institutionId,
    email: person.email,
    role: person.role,
    status: 'accepted',
    tokenHash: id.replace(/-/g, '').padEnd(64, '0'),
    createdAt: new Date('2026-11-01T12:00:00Z').toISOString(),
    expiresAt: new Date('2026-11-15T12:00:00Z').toISOString(),
    acceptedAt: new Date('2026-11-02T12:00:00Z').toISOString(),
    acceptedUserId: person.userId,
    acceptedName: person.name,
    authLinkId: `aaaaaaaa-1111-4000-8000-${person.userId.slice(-12)}`,
    endedAt: null,
  })
}
