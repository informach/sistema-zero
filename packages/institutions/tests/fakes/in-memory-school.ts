import {
  type InstitutionStaffRole,
  isSchoolContractInForce,
  type SchoolChargeStatus,
  type SchoolContractStatus,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import { SCHOOL_MAX_TEACHERS } from '@sistemazero/core/school-pricing'
import {
  type ChargeChange,
  type ChargeRecord,
  type ContractModuleRecord,
  type ContractPlan,
  type ContractRecord,
  type ImplantationStepChange,
  type ImplantationStepRecord,
  type NewCharge,
  type NewContract,
  type NewImplantationStep,
  type NewSchoolClass,
  type NewSchoolYear,
  type SchoolClassPatch,
  type SchoolClassRecord,
  SchoolConflictError,
  type SchoolInstitution,
  type SchoolMemberRef,
  type SchoolRowLock,
  type SchoolRun,
  type SchoolStaffPerson,
  type SchoolStaffRepository,
  type SchoolTeacherCounts,
  type SchoolTenantRepository,
  type SchoolTenantTx,
  type SchoolYearPatch,
  type SchoolYearRecord,
} from '../../src/domain/school'
import { SCHOOL_CONFLICT_MESSAGES } from '../../src/infrastructure/persistence/drizzle/school.repository'
import type { InMemoryInvitationStore, InMemoryStaffRepository } from './in-memory'

type StoredYear = SchoolYearRecord & { institutionId: string }
type StoredClass = Omit<SchoolClassRecord, 'teacherIds'> & { institutionId: string }
type StoredTeacher = { classId: string; institutionId: string; userId: string; at: number }

interface SchoolState {
  years: StoredYear[]
  classes: StoredClass[]
  teachers: StoredTeacher[]
  contracts: ContractRecord[]
  charges: ChargeRecord[]
  steps: ImplantationStepRecord[]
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
  }
  /** Alunos com matrícula ativa por escola (a costura do E3). */
  readonly seatsUsed = new Map<string, number>()
  /** Alunos por turma (a costura do E3). */
  readonly students = new Map<string, number>()
  /** As travas de linha pedidas (`year:share:<id>`, `class:update:<id>`...), na ordem. */
  readonly locks: string[] = []
  /**
   * Roda antes de a mudança do contrato travar a linha: o teste grava ali o que outra transação
   * gravaria no meio (a corrida entre a leitura do serviço e a gravação).
   */
  beforeContractLock: (() => Promise<void>) | null = null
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

  async seatsUsed(): Promise<number> {
    return this.world.seatsUsed.get(this.institutionId) ?? 0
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
    return new Map(
      [...this.world.students.entries()].filter(([classId]) => classIds.includes(classId)),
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

  async seatsUsed(institutionId: string): Promise<number> {
    return this.world.seatsUsed.get(institutionId) ?? 0
  }

  async classIds(institutionId: string): Promise<string[]> {
    return this.s.classes.filter((c) => c.institutionId === institutionId).map((c) => c.id)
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
      const change = await plan(structuredClone(found), async () => ({
        professors: this.world.professorsTaken(institutionId),
        seatsUsed: this.world.seatsUsed.get(institutionId) ?? 0,
      }))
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
