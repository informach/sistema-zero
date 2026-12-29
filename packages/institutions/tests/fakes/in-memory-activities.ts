import type { GuardianAuthorizationRequest } from '@sistemazero/core/family-identity'
import {
  type AssignmentStatus,
  type InstitutionGrade,
  type SchoolClassAgeBand,
  type SchoolContentRef,
  type SchoolEnrollmentStatus,
  type SchoolStaffRole,
  type SchoolZappyRule,
  suggestedSchoolClassAgeBand,
} from '@sistemazero/core/institutions'
import type { GatewayResult, LessonEvidenceCall } from '../../src/domain/invitation'
import {
  type ContractRecord,
  type SchoolClassPatch,
  type SchoolClassRecord,
  SchoolConflictError,
  type SchoolInstitution,
  type SchoolMemberRef,
  type SchoolRowLock,
  type SchoolRun,
  type SchoolSpaceRepository,
  type SchoolStaffPerson,
  type SchoolTenantTx,
  type SchoolYearRecord,
} from '../../src/domain/school'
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
} from '../../src/domain/school-activities'

type Stored<T> = T & { institutionId: string }
type StoredActivity = Omit<SchoolActivityRecord, 'className' | 'grade' | 'instruction'>
type StoredInstruction = Stored<ActivityInstructionRecord> & { activityId: string }
type StoredStudent = {
  institutionId: string
  id: string
  activityId: string
  classEnrollmentId: string
  contentRevisionId: string
  instructionVersion: number
  seenInstructionVersion: number | null
  firstOpenedAt: string | null
  lateJoin: boolean
  addedBy: string
  createdAt: string
}
type StoredThread = Stored<ActivityThreadRecord>
type StoredMessage = Stored<ActivityMessageRecord>
type StoredSession = Stored<ClassSessionRecord>

interface ActivitiesState {
  institutions: Map<string, SchoolInstitution>
  /** Os convites aceitos: `<escola>:<pessoa>` → papéis (com o nome do aceite). */
  members: Map<string, { name: string | null; roles: SchoolStaffRole[] }>
  classes: Stored<SchoolClassRecord>[]
  /** G1b: o ano letivo de cada turma (`addClass` cria um ativo até 15/12/2027). */
  years: Stored<SchoolYearRecord>[]
  contracts: ContractRecord[]
  enrollments: Stored<ClassStudentRef>[]
  activities: StoredActivity[]
  observations: (import('@sistemazero/core/pedagogical-observations').PedagogicalObservationRevision & {
    institutionId: string
    activityId: string
    enrollmentId: string
  })[]
  plans: (import('@sistemazero/core/pedagogical-planning').GuidePlanningRevision & {
    institutionId: string
    activityId: string
  })[]
  instructions: StoredInstruction[]
  students: StoredStudent[]
  threads: StoredThread[]
  messages: StoredMessage[]
  sessions: StoredSession[]
}

function emptyState(): ActivitiesState {
  return {
    institutions: new Map(),
    members: new Map(),
    classes: [],
    years: [],
    contracts: [],
    enrollments: [],
    activities: [],
    observations: [],
    plans: [],
    instructions: [],
    students: [],
    threads: [],
    messages: [],
    sessions: [],
  }
}

function clone(state: ActivitiesState): ActivitiesState {
  return {
    institutions: new Map(state.institutions),
    members: new Map(state.members),
    classes: state.classes.map((c) => ({ ...c, teacherIds: [...c.teacherIds] })),
    years: state.years.map((y) => ({ ...y })),
    contracts: state.contracts.map((c) => ({ ...c, modules: c.modules.map((m) => ({ ...m })) })),
    enrollments: state.enrollments.map((e) => ({ ...e })),
    activities: state.activities.map((a) => ({
      ...a,
      content: { ...a.content },
      draftEnrollmentIds: [...a.draftEnrollmentIds],
    })),
    observations: structuredClone(state.observations),
    plans: structuredClone(state.plans),
    instructions: state.instructions.map((i) => ({ ...i })),
    students: state.students.map((s) => ({ ...s })),
    threads: state.threads.map((t) => ({ ...t })),
    messages: state.messages.map((m) => ({ ...m })),
    sessions: state.sessions.map((s) => ({ ...s })),
  }
}

const OPEN_ENROLLMENT: readonly SchoolEnrollmentStatus[] = ['solicitada', 'ativa']

/**
 * O banco da atividade da escola em memória (E4), com as regras do Postgres que importam aqui: o
 * espaço de uma escola nunca vê a outra (o filtro do `run`), o único do `request_id`, uma aula aberta
 * por turma, um aluno por atividade (o primeiro fica), a FK de quem recebe (a matrícula da mesma
 * escola) e a volta atrás inteira quando o trabalho lança (a transação). As travas pedidas ficam em
 * `locks`, na ordem.
 */
export class InMemoryActivitiesWorld {
  state: ActivitiesState = emptyState()
  readonly locks: string[] = []
  /**
   * Os `request_id` das tarefas antigas (lote 18, sem turma), `<escola>:<pedido>`: o único do pedido
   * vale para as duas, mas a atividade da turma nunca as lê.
   */
  readonly legacyRequests = new Set<string>()
  /**
   * A corrida do mesmo pedido: a próxima busca por este `request_id` ainda não vê a outra criação
   * (ela grava entre a busca e o INSERT desta). Vale uma vez.
   */
  readonly racingRequests = new Set<string>()
  private seq = 0
  private tick = Date.parse('2027-03-01T12:00:00.000Z')

  id(): string {
    this.seq += 1
    return `ac000000-0000-4000-8000-${String(this.seq).padStart(12, '0')}`
  }

  /** O instante de cada gravação (sempre sobe, como o relógio do banco). */
  stamp(): string {
    this.tick += 1000
    return new Date(this.tick).toISOString()
  }

  addSchool(id: string, status: SchoolInstitution['status'] = 'em_uso'): void {
    this.state.institutions.set(id, {
      id,
      kind: 'escola',
      name: `Escola ${id.slice(0, 4)}`,
      unitName: null,
      status,
    })
  }

  addMember(institutionId: string, userId: string, roles: SchoolStaffRole[], name = 'Paula') {
    this.state.members.set(`${institutionId}:${userId}`, { name, roles })
  }

  removeMember(institutionId: string, userId: string): void {
    this.state.members.delete(`${institutionId}:${userId}`)
  }

  addClass(
    institutionId: string,
    input: {
      name?: string
      grade?: InstitutionGrade
      zappyRule?: SchoolZappyRule | null
      ageBand?: SchoolClassAgeBand
      rankingEnabled?: boolean
      multiplayerEnabled?: boolean
    } = {},
    teacherIds: string[] = [],
  ): string {
    const id = this.id()
    const at = this.stamp()
    const schoolYearId = this.id()
    this.state.years.push({
      institutionId,
      id: schoolYearId,
      label: '2027',
      startsOn: '2027-02-01',
      endsOn: '2027-12-15',
      status: 'ativo',
      createdAt: at,
      updatedAt: at,
    })
    this.state.classes.push({
      institutionId,
      id,
      schoolYearId,
      name: input.name ?? '5º A',
      grade: input.grade ?? 'ef5',
      shift: 'tarde',
      capacity: 40,
      zappyRule: input.zappyRule ?? null,
      ageBand: input.ageBand ?? suggestedSchoolClassAgeBand(input.grade ?? 'ef5'),
      rankingEnabled: input.rankingEnabled ?? false,
      multiplayerEnabled: input.multiplayerEnabled ?? false,
      status: 'ativa',
      endedAt: null,
      createdAt: at,
      updatedAt: at,
      teacherIds,
    })
    return id
  }

  /** G1b: muda o ano letivo da turma (a situação, o último dia). */
  setYearOf(classId: string, patch: Partial<Pick<SchoolYearRecord, 'status' | 'endsOn'>>): void {
    const klass = this.state.classes.find((c) => c.id === classId)
    const year = this.state.years.find((y) => y.id === klass?.schoolYearId)
    if (year) Object.assign(year, patch)
  }

  /** G1b: liga ou desliga o ranking da turma. */
  setRanking(classId: string, enabled: boolean): void {
    const klass = this.state.classes.find((c) => c.id === classId)
    if (klass) klass.rankingEnabled = enabled
  }

  closeClass(classId: string): void {
    const klass = this.state.classes.find((c) => c.id === classId)
    if (klass) {
      klass.status = 'encerrada'
      klass.endedAt = this.stamp()
    }
  }

  /** O contrato em vigor com a Biblioteca Escolar (todas as turmas, ou as dadas). */
  addContract(institutionId: string, library: { allClasses: boolean; classIds?: string[] } | null) {
    const at = this.stamp()
    this.state.contracts.push({
      id: this.id(),
      institutionId,
      status: 'ativo',
      seats: 40,
      maxTeachers: 4,
      priceBands: [],
      implantationCents: 0,
      startsOn: '2027-02-01',
      endsOn: null,
      noticeOn: null,
      createdBy: institutionId,
      createdAt: at,
      updatedAt: at,
      modules: library
        ? [
            {
              module: 'biblioteca_escolar',
              allClasses: library.allClasses,
              classIds: library.classIds ?? [],
            },
          ]
        : [],
    })
  }

  addStudent(
    institutionId: string,
    classId: string,
    name: string,
    opts: { status?: SchoolEnrollmentStatus; profileId?: string | null } = {},
  ): string {
    const id = this.id()
    const status = opts.status ?? 'ativa'
    this.state.enrollments.push({
      institutionId,
      enrollmentId: id,
      classId,
      name,
      profileId: opts.profileId ?? null,
      status,
      activatedAt: status === 'ativa' ? this.stamp() : null,
    })
    return id
  }

  setEnrollment(enrollmentId: string, patch: Partial<ClassStudentRef>): void {
    const found = this.state.enrollments.find((e) => e.enrollmentId === enrollmentId)
    if (found) Object.assign(found, patch)
  }

  tenant(institutionId: string): SchoolActivitiesTenantRepository {
    const world = this
    return {
      institutionId,
      async run<T>(
        member: SchoolMemberRef | null,
        work: (tx: SchoolActivitiesTx, role: SchoolStaffRole | null) => Promise<T>,
      ): Promise<SchoolRun<T>> {
        const before = clone(world.state)
        try {
          let role: SchoolStaffRole | null = null
          if (member) {
            const accepted = world.state.members.get(`${institutionId}:${member.userId}`)
            role = member.roles.find((r) => accepted?.roles.includes(r)) ?? null
            if (!role) return { ok: false }
          }
          const value = await work(new InMemoryActivitiesTx(world, institutionId), role)
          return { ok: true, value }
        } catch (error) {
          world.state = before
          throw error
        }
      },
    }
  }

  /**
   * Multiplayer na escola: o espaço da escola com o que o serviço das salas de jogo usa (as turmas,
   * o ano, mudar a turma), sobre o mesmo estado das atividades.
   */
  gameRoomsTenant(institutionId: string): SchoolSpaceRepository<SchoolTenantTx> {
    const world = this
    const base = this.tenant(institutionId)
    return {
      run<T>(
        member: SchoolMemberRef | null,
        work: (tx: SchoolTenantTx, role: SchoolStaffRole | null) => Promise<T>,
      ) {
        return base.run(member, (tx, role) => {
          const mine = () => world.state.classes.filter((c) => c.institutionId === institutionId)
          const extended = Object.assign(Object.create(tx), {
            async classes() {
              const found = await Promise.all(mine().map((c) => tx.findClass(c.id)))
              return found.filter((c) => c !== null)
            },
            async updateClass(classId: string, patch: SchoolClassPatch) {
              const row = mine().find((c) => c.id === classId && c.status === 'ativa')
              if (!row) return null
              Object.assign(row, patch, { updatedAt: world.stamp() })
              return tx.findClass(classId)
            },
          })
          return work(extended as unknown as SchoolTenantTx, role)
        })
      },
    }
  }

  system(): SchoolActivitiesSystemRepository {
    return new InMemoryActivitiesSystem(this)
  }

  /** A atividade com a turma e a instrução de agora (como a junção do repositório). */
  record(activity: StoredActivity): SchoolActivityRecord {
    const klass = this.state.classes.find((c) => c.id === activity.classId)
    if (!klass) throw new Error('atividade sem turma')
    const instruction = this.state.instructions.find(
      (i) => i.activityId === activity.id && i.version === activity.instructionVersion,
    )
    return {
      ...activity,
      content: { ...activity.content },
      draftEnrollmentIds: [...activity.draftEnrollmentIds],
      className: klass.name,
      grade: klass.grade,
      instruction:
        activity.instructionVersion > 0 && instruction
          ? {
              version: instruction.version,
              text: instruction.body,
              createdAt: instruction.createdAt,
            }
          : null,
    }
  }

  studentRecord(student: StoredStudent): ActivityStudentRecord {
    const enrollment = this.state.enrollments.find(
      (e) => e.enrollmentId === student.classEnrollmentId,
    )
    if (!enrollment) throw new Error('aluno sem matrícula')
    return {
      id: student.id,
      classEnrollmentId: student.classEnrollmentId,
      name: enrollment.name,
      profileId: enrollment.profileId,
      enrollmentStatus: enrollment.status,
      contentRevisionId: student.contentRevisionId,
      instructionVersion: student.instructionVersion,
      seenInstructionVersion: student.seenInstructionVersion,
      firstOpenedAt: student.firstOpenedAt,
      lateJoin: student.lateJoin,
      createdAt: student.createdAt,
    }
  }
}

const byName = (a: { name: string; id: string }, b: { name: string; id: string }) =>
  a.name < b.name ? -1 : a.name > b.name ? 1 : a.id.localeCompare(b.id)

class InMemoryActivitiesTx implements SchoolActivitiesTx {
  constructor(
    private readonly world: InMemoryActivitiesWorld,
    private readonly institutionId: string,
  ) {}

  private get s(): ActivitiesState {
    return this.world.state
  }

  private mine<T extends { institutionId: string }>(rows: T[]): T[] {
    return rows.filter((row) => row.institutionId === this.institutionId)
  }

  async institution(): Promise<SchoolInstitution | null> {
    return this.s.institutions.get(this.institutionId) ?? null
  }

  async findClass(classId: string, lock?: SchoolRowLock): Promise<SchoolClassRecord | null> {
    if (lock) this.world.locks.push(`class:${lock}:${classId}`)
    const found = this.mine(this.s.classes).find((c) => c.id === classId)
    if (!found) return null
    const { institutionId: _, ...record } = found
    return { ...record, teacherIds: [...record.teacherIds] }
  }

  async findYear(yearId: string): Promise<SchoolYearRecord | null> {
    const found = this.mine(this.s.years).find((y) => y.id === yearId)
    if (!found) return null
    const { institutionId: _, ...record } = found
    return { ...record }
  }

  async contractInForce(): Promise<ContractRecord | null> {
    return (
      this.mine(this.s.contracts).find((c) => c.status === 'ativo' || c.status === 'em_aviso') ??
      null
    )
  }

  async staffPeople(userIds: readonly string[]): Promise<SchoolStaffPerson[]> {
    return userIds.flatMap((userId) => {
      const member = this.s.members.get(`${this.institutionId}:${userId}`)
      return member ? [{ userId, name: member.name, roles: [...member.roles] }] : []
    })
  }

  async teacherClassIds(userId: string): Promise<string[]> {
    return this.mine(this.s.classes)
      .filter((c) => c.teacherIds.includes(userId))
      .map((c) => c.id)
  }

  private ref(e: Stored<ClassStudentRef>): ClassStudentRef {
    const { institutionId: _, ...ref } = e
    return { ...ref }
  }

  async classStudents(
    classId: string,
    statuses: readonly SchoolEnrollmentStatus[],
  ): Promise<ClassStudentRef[]> {
    return this.mine(this.s.enrollments)
      .filter((e) => e.classId === classId && statuses.includes(e.status))
      .map((e) => this.ref(e))
      .sort((a, b) =>
        byName({ name: a.name, id: a.enrollmentId }, { name: b.name, id: b.enrollmentId }),
      )
  }

  async enrollmentsByIds(ids: readonly string[]): Promise<ClassStudentRef[]> {
    return this.mine(this.s.enrollments)
      .filter((e) => ids.includes(e.enrollmentId))
      .map((e) => this.ref(e))
  }

  async enrollmentsOfProfile(profileId: string): Promise<ClassStudentRef[]> {
    return this.mine(this.s.enrollments)
      .filter((e) => e.profileId === profileId && OPEN_ENROLLMENT.includes(e.status))
      .map((e) => this.ref(e))
  }

  private activity(id: string): StoredActivity | undefined {
    return this.mine(this.s.activities).find((a) => a.id === id)
  }

  async findActivity(id: string, lock?: SchoolRowLock): Promise<SchoolActivityRecord | null> {
    const found = this.activity(id)
    if (!found) return null
    if (lock) this.world.locks.push(`activity:${lock}:${id}`)
    return this.world.record(found)
  }

  async findActivityByRequest(requestId: string): Promise<SchoolActivityRecord | null> {
    if (this.world.racingRequests.delete(requestId)) return null
    const found = this.mine(this.s.activities).find((a) => a.requestId === requestId)
    return found ? this.world.record(found) : null
  }

  async listActivities(
    filter: ActivityListFilter,
    page: ActivityPage,
  ): Promise<SchoolActivityRecord[]> {
    const wanted = (a: StoredActivity) =>
      filter.state === 'rascunhos'
        ? a.status === 'rascunho'
        : filter.state === 'encerradas'
          ? a.status === 'encerrada' && a.endedReason === 'encerrada'
          : a.status === 'ativa'
    return this.mine(this.s.activities)
      .filter(
        (a) =>
          wanted(a) &&
          (filter.classIds === null || filter.classIds.includes(a.classId)) &&
          (!filter.classId || a.classId === filter.classId),
      )
      .sort((a, b) => b.cursorAt.localeCompare(a.cursorAt) || b.id.localeCompare(a.id))
      .filter(
        (a) =>
          !page.after ||
          a.cursorAt < page.after.createdAt ||
          (a.cursorAt === page.after.createdAt && a.id < page.after.id),
      )
      .slice(0, page.limit)
      .map((a) => this.world.record(a))
  }

  async receivedActivities(
    enrollmentIds: readonly string[],
    limit: number,
  ): Promise<ReceivedActivityRecord[]> {
    const out: ReceivedActivityRecord[] = []
    const open = this.mine(this.s.activities)
      .filter((a) => a.status === 'ativa')
      .sort((a, b) => b.cursorAt.localeCompare(a.cursorAt) || b.id.localeCompare(a.id))
    for (const activity of open)
      for (const student of this.mine(this.s.students))
        if (student.activityId === activity.id && enrollmentIds.includes(student.classEnrollmentId))
          out.push({
            activity: this.world.record(activity),
            enrollmentId: student.classEnrollmentId,
          })
    return out.slice(0, limit)
  }

  async receivedLessonActivity(
    enrollmentIds: readonly string[],
    lessonId: string,
  ): Promise<string | null> {
    const open = this.mine(this.s.activities)
      .filter(
        (a) =>
          a.status === 'ativa' &&
          a.content.kind === 'jornada_aula' &&
          a.content.id.toLowerCase() === lessonId.toLowerCase(),
      )
      .sort((a, b) => b.cursorAt.localeCompare(a.cursorAt) || b.id.localeCompare(a.id))
    for (const activity of open)
      if (
        this.mine(this.s.students).some(
          (student) =>
            student.activityId === activity.id && enrollmentIds.includes(student.classEnrollmentId),
        )
      )
        return activity.id
    return null
  }

  async createActivity(input: NewSchoolActivity): Promise<SchoolActivityRecord> {
    // O único `assignments_request_uq` (por escola), com a tarefa antiga também.
    if (
      input.requestId &&
      (this.mine(this.s.activities).some((a) => a.requestId === input.requestId) ||
        this.world.legacyRequests.has(`${this.institutionId}:${input.requestId}`))
    )
      throw new SchoolConflictError(
        'Esta atividade já foi criada. Abra a lista de novo.',
        'assignments_request_uq',
      )
    const at = this.world.stamp()
    const activity: StoredActivity = {
      id: this.world.id(),
      institutionId: this.institutionId,
      classId: input.classId,
      status: 'rascunho',
      endedReason: null,
      requestId: input.requestId,
      createdBy: input.createdBy,
      createdByName: input.createdByName,
      createdByRole: input.createdByRole,
      content: { ...input.content },
      audience: input.audience,
      draftEnrollmentIds: [...input.draftEnrollmentIds],
      instructionVersion: 0,
      dueAt: input.dueAt?.toISOString() ?? null,
      mayContinueAtHome: input.mayContinueAtHome,
      passedAt: null,
      endedAt: null,
      endedBy: null,
      createdAt: at,
      updatedAt: at,
      cursorAt: at,
    }
    this.s.activities.push(activity)
    return this.world.record(activity)
  }

  async updateActivity(
    id: string,
    expected: readonly AssignmentStatus[],
    patch: SchoolActivityPatch,
  ): Promise<SchoolActivityRecord | null> {
    const found = this.activity(id)
    if (!found || !expected.includes(found.status)) return null
    if (patch.content) found.content = { ...patch.content }
    if (patch.audience !== undefined) found.audience = patch.audience
    if (patch.draftEnrollmentIds !== undefined)
      found.draftEnrollmentIds = [...patch.draftEnrollmentIds]
    if (patch.dueAt !== undefined) found.dueAt = patch.dueAt?.toISOString() ?? null
    if (patch.mayContinueAtHome !== undefined) found.mayContinueAtHome = patch.mayContinueAtHome
    if (patch.open) {
      found.status = 'ativa'
      found.passedAt = patch.open.at.toISOString()
      found.draftEnrollmentIds = []
    }
    if (patch.end) {
      found.status = 'encerrada'
      found.endedReason = patch.end.reason
      found.endedAt = patch.end.at.toISOString()
      found.endedBy = patch.end.by
      found.draftEnrollmentIds = []
    }
    found.updatedAt = this.world.stamp()
    return this.world.record(found)
  }

  async addInstruction(activityId: string, body: string, createdBy: string, at: Date) {
    const found = this.activity(activityId)
    if (!found) throw new Error('atividade não achada')
    found.instructionVersion += 1
    this.s.instructions.push({
      institutionId: this.institutionId,
      activityId,
      version: found.instructionVersion,
      body,
      createdBy,
      createdAt: at.toISOString(),
    })
    return found.instructionVersion
  }

  async pedagogicalIndicatorContents() {
    return { items: [], hasMore: false }
  }
  async pedagogicalIndicators(
    _classId: string,
    _filters: import('@sistemazero/core/pedagogical-indicators').PedagogicalIndicatorFilters,
  ): Promise<import('@sistemazero/core/pedagogical-indicators').PedagogicalIndicatorMeasure[]> {
    return []
  }
  async pedagogicalObservations(activityId: string, enrollmentId: string) {
    return this.mine(this.s.observations)
      .filter((r) => r.activityId === activityId && r.enrollmentId === enrollmentId)
      .sort((a, b) => b.revision - a.revision || b.id.localeCompare(a.id))
      .map(({ institutionId, activityId, enrollmentId, ...r }) => structuredClone(r))
  }
  async addPedagogicalObservation(
    activityId: string,
    enrollmentId: string,
    record: import('@sistemazero/core/pedagogical-observations').PedagogicalObservationRevision,
  ) {
    this.s.observations.push({
      ...structuredClone(record),
      institutionId: this.institutionId,
      activityId,
      enrollmentId,
    })
  }
  async pedagogicalPlans(activityId: string) {
    return this.mine(this.s.plans)
      .filter((r) => r.activityId === activityId)
      .sort((a, b) => b.revision - a.revision)
      .slice(0, 20)
      .map(({ institutionId, activityId, ...r }) => structuredClone(r))
  }
  async addPedagogicalPlan(
    activityId: string,
    row: import('@sistemazero/core/pedagogical-planning').GuidePlanningRevision,
  ) {
    this.s.plans.push({ ...structuredClone(row), institutionId: this.institutionId, activityId })
  }
  async instructions(activityId: string): Promise<ActivityInstructionRecord[]> {
    return this.mine(this.s.instructions)
      .filter((i) => i.activityId === activityId)
      .sort((a, b) => b.version - a.version)
      .map((i) => ({
        version: i.version,
        body: i.body,
        createdBy: i.createdBy,
        createdAt: i.createdAt,
      }))
  }

  async activityStudents(activityId: string, page?: StudentPage): Promise<ActivityStudentRecord[]> {
    const rows = this.mine(this.s.students)
      .filter((s) => s.activityId === activityId)
      .map((s) => this.world.studentRecord(s))
      .sort((a, b) =>
        byName(
          { name: a.name, id: a.classEnrollmentId },
          { name: b.name, id: b.classEnrollmentId },
        ),
      )
      .filter(
        (r) => !page?.after || byName({ name: r.name, id: r.classEnrollmentId }, page.after) > 0,
      )
    return page ? rows.slice(0, page.limit) : rows
  }

  async activityStudent(activityId: string, enrollmentId: string) {
    const found = this.mine(this.s.students).find(
      (s) => s.activityId === activityId && s.classEnrollmentId === enrollmentId,
    )
    return found ? this.world.studentRecord(found) : null
  }

  async studentCounts(activityIds: readonly string[]): Promise<Map<string, number>> {
    const out = new Map<string, number>()
    for (const s of this.mine(this.s.students))
      if (activityIds.includes(s.activityId))
        out.set(s.activityId, (out.get(s.activityId) ?? 0) + 1)
    return out
  }

  async addStudents(activityId: string, rows: readonly NewActivityStudent[]): Promise<number> {
    let added = 0
    for (const row of rows) {
      // A FK composta: a matrícula da MESMA escola.
      if (!this.mine(this.s.enrollments).some((e) => e.enrollmentId === row.classEnrollmentId))
        throw new Error('23503: matrícula de outra escola')
      if (
        this.s.students.some(
          (s) => s.activityId === activityId && s.classEnrollmentId === row.classEnrollmentId,
        )
      )
        continue
      this.s.students.push({
        institutionId: this.institutionId,
        id: this.world.id(),
        activityId,
        classEnrollmentId: row.classEnrollmentId,
        contentRevisionId: row.contentRevisionId,
        instructionVersion: row.instructionVersion,
        seenInstructionVersion: null,
        firstOpenedAt: null,
        lateJoin: row.lateJoin,
        addedBy: row.addedBy,
        createdAt: this.world.stamp(),
      })
      added++
    }
    return added
  }

  async markOpened(activityId: string, enrollmentId: string, version: number, at: Date) {
    const found = this.mine(this.s.students).find(
      (s) => s.activityId === activityId && s.classEnrollmentId === enrollmentId,
    )
    if (!found) return
    found.seenInstructionVersion = version
    found.firstOpenedAt ??= at.toISOString()
  }

  async threadOf(activityId: string, enrollmentId: string): Promise<ActivityThreadRecord | null> {
    const found = this.mine(this.s.threads).find(
      (t) => t.assignmentId === activityId && t.classEnrollmentId === enrollmentId,
    )
    if (!found) return null
    const { institutionId: _, ...thread } = found
    return thread
  }

  async ensureThread(activityId: string, enrollmentId: string): Promise<ActivityThreadRecord> {
    const existing = await this.threadOf(activityId, enrollmentId)
    if (existing) return existing
    const thread = {
      institutionId: this.institutionId,
      id: this.world.id(),
      assignmentId: activityId,
      classEnrollmentId: enrollmentId,
      createdAt: this.world.stamp(),
    }
    this.s.threads.push(thread)
    const { institutionId: _, ...out } = thread
    return out
  }

  async messages(threadId: string, page: MessagePage): Promise<ActivityMessageRecord[]> {
    return this.mine(this.s.messages)
      .filter((m) => m.threadId === threadId)
      .sort((a, b) => b.cursorAt.localeCompare(a.cursorAt) || b.id.localeCompare(a.id))
      .filter(
        (m) =>
          !page.before ||
          m.cursorAt < page.before.createdAt ||
          (m.cursorAt === page.before.createdAt && m.id < page.before.id),
      )
      .slice(0, page.limit)
      .map(({ institutionId: _, ...m }) => ({ ...m }))
  }

  async addMessage(input: NewActivityMessage): Promise<ActivityMessageRecord> {
    const at = this.world.stamp()
    const message: StoredMessage = {
      institutionId: this.institutionId,
      id: this.world.id(),
      threadId: input.threadId,
      authorKind: input.authorKind,
      kind: input.kind ?? 'recado',
      authorUserId: input.authorUserId,
      body: input.body,
      createdAt: at,
      readByStudentAt: null,
      readByTeacherAt: null,
      cursorAt: at,
    }
    // O CHECK do banco (`assignment_messages_kind_check`): o chamado é só do aluno.
    if (message.kind === 'ajuda' && message.authorKind !== 'aluno')
      throw new Error('assignment_messages_kind_check')
    this.s.messages.push(message)
    const { institutionId: _, ...out } = message
    return { ...out }
  }

  async addHelpCall(
    input: Omit<NewActivityMessage, 'authorKind' | 'kind'>,
  ): Promise<{ message: ActivityMessageRecord; created: boolean }> {
    const open = await this.openHelpCall(input.threadId)
    if (open) return { message: open, created: false }
    return {
      message: await this.addMessage({ ...input, authorKind: 'aluno', kind: 'ajuda' }),
      created: true,
    }
  }

  async openHelpCall(threadId: string): Promise<ActivityMessageRecord | null> {
    const found = this.mine(this.s.messages)
      .filter(
        (m) =>
          m.threadId === threadId &&
          m.authorKind === 'aluno' &&
          m.kind === 'ajuda' &&
          m.readByTeacherAt === null,
      )
      .sort((a, b) => b.cursorAt.localeCompare(a.cursorAt) || b.id.localeCompare(a.id))[0]
    if (!found) return null
    const { institutionId: _, ...out } = found
    return { ...out }
  }

  async markRead(threadId: string, reader: MessageReader, at: Date): Promise<number> {
    let n = 0
    for (const m of this.mine(this.s.messages)) {
      if (m.threadId !== threadId) continue
      if (reader === 'professor' && m.authorKind === 'aluno' && m.readByTeacherAt === null) {
        m.readByTeacherAt = at.toISOString()
        n++
      }
      if (reader === 'aluno' && m.authorKind === 'professor' && m.readByStudentAt === null) {
        m.readByStudentAt = at.toISOString()
        n++
      }
    }
    return n
  }

  async unread(
    activityIds: readonly string[],
    reader: MessageReader,
  ): Promise<Map<string, Map<string, number>>> {
    const out = new Map<string, Map<string, number>>()
    for (const thread of this.mine(this.s.threads)) {
      if (!activityIds.includes(thread.assignmentId)) continue
      const n = this.mine(this.s.messages).filter(
        (m) =>
          m.threadId === thread.id &&
          (reader === 'professor'
            ? m.authorKind === 'aluno' && m.readByTeacherAt === null
            : m.authorKind === 'professor' && m.readByStudentAt === null),
      ).length
      if (!n) continue
      const byStudent = out.get(thread.assignmentId) ?? new Map<string, number>()
      byStudent.set(thread.classEnrollmentId, n)
      out.set(thread.assignmentId, byStudent)
    }
    return out
  }

  async unreadActivities(
    classIds: readonly string[],
    limit: number,
  ): Promise<{ activity: SchoolActivityRecord; unread: number; helpCalls: number }[]> {
    const out: { activity: SchoolActivityRecord; unread: number; helpCalls: number }[] = []
    const wanted = this.mine(this.s.activities)
      .filter(
        (a) =>
          classIds.includes(a.classId) &&
          (a.status === 'ativa' || (a.status === 'encerrada' && a.endedReason === 'encerrada')),
      )
      .sort((a, b) => b.cursorAt.localeCompare(a.cursorAt) || b.id.localeCompare(a.id))
    for (const activity of wanted) {
      const threads = new Set(
        this.mine(this.s.threads)
          .filter((t) => t.assignmentId === activity.id)
          .map((t) => t.id),
      )
      const unread = this.mine(this.s.messages).filter(
        (m) => threads.has(m.threadId) && m.authorKind === 'aluno' && m.readByTeacherAt === null,
      )
      const helpCalls = unread.filter((m) => m.kind === 'ajuda').length
      if (unread.length)
        out.push({ activity: this.world.record(activity), unread: unread.length, helpCalls })
    }
    return out.slice(0, limit)
  }

  private session(row: StoredSession): ClassSessionRecord {
    const { institutionId: _, ...session } = row
    return { ...session }
  }

  async openSessionOf(classId: string, lock?: SchoolRowLock): Promise<ClassSessionRecord | null> {
    const found = this.mine(this.s.sessions).find(
      (s) => s.classId === classId && s.closedAt === null,
    )
    if (found && lock) this.world.locks.push(`session:${lock}:${found.id}`)
    return found ? this.session(found) : null
  }

  async findSession(id: string, lock?: SchoolRowLock): Promise<ClassSessionRecord | null> {
    const found = this.mine(this.s.sessions).find((s) => s.id === id)
    if (found && lock) this.world.locks.push(`session:${lock}:${id}`)
    return found ? this.session(found) : null
  }

  async createSession(input: NewClassSession): Promise<ClassSessionRecord> {
    // O único parcial: uma aula aberta por turma.
    if (this.s.sessions.some((s) => s.classId === input.classId && s.closedAt === null))
      throw new SchoolConflictError(
        'Esta turma já está em aula. Encerre a aula de agora antes de começar outra.',
        'class_sessions_open_uq',
      )
    const row: StoredSession = {
      institutionId: this.institutionId,
      id: this.world.id(),
      classId: input.classId,
      assignmentId: input.assignmentId,
      openedBy: input.openedBy,
      openedAt: input.openedAt.toISOString(),
      closesAt: input.closesAt.toISOString(),
      closedAt: null,
      closedBy: null,
      zappyWindow: input.zappyWindow,
      updatedAt: input.openedAt.toISOString(),
    }
    this.s.sessions.push(row)
    return this.session(row)
  }

  async updateSession(id: string, patch: ClassSessionPatch): Promise<ClassSessionRecord | null> {
    const found = this.mine(this.s.sessions).find((s) => s.id === id && s.closedAt === null)
    if (!found) return null
    if (patch.zappyWindow !== undefined) found.zappyWindow = patch.zappyWindow
    if (patch.closed) {
      if (patch.closed === 'at_scheduled_end') {
        found.closedAt = found.closesAt
        found.closedBy = null
      } else {
        found.closedAt = patch.closed.at.toISOString()
        found.closedBy = patch.closed.by
      }
      found.zappyWindow = false
    }
    return this.session(found)
  }
}

/** A porta do sistema em memória: a rota interna do Members e a leitura da família. */
class InMemoryActivitiesSystem implements SchoolActivitiesSystemRepository {
  constructor(private readonly world: InMemoryActivitiesWorld) {}

  async classSessionStatus(
    institutionId: string,
    ref: { classId: string } | { profileId: string },
  ): Promise<ClassSessionStatusRecord | null> {
    const s = this.world.state
    let classId: string | undefined
    if ('classId' in ref) classId = ref.classId
    else
      classId = s.enrollments.find(
        (e) =>
          e.institutionId === institutionId &&
          e.profileId === ref.profileId &&
          e.status === 'ativa',
      )?.classId
    const klass = s.classes.find((c) => c.id === classId && c.institutionId === institutionId)
    if (!klass) return null
    const session = s.sessions.find(
      (x) => x.institutionId === institutionId && x.classId === klass.id && x.closedAt === null,
    )
    return {
      classId: klass.id,
      grade: klass.grade,
      ageBand: klass.ageBand,
      zappyRule: klass.zappyRule,
      session: session ? (({ institutionId: _, ...rest }) => ({ ...rest }))(session) : null,
    }
  }

  async familyThreads(
    profileId: string,
    limits: { threads: number; messages: number },
  ): Promise<FamilyThreadRecord[]> {
    const s = this.world.state
    const mine = new Set(
      s.enrollments.filter((e) => e.profileId === profileId).map((e) => e.enrollmentId),
    )
    return s.threads
      .filter((t) => mine.has(t.classEnrollmentId))
      .slice(0, limits.threads)
      .map((thread) => {
        const activity = s.activities.find((a) => a.id === thread.assignmentId)
        const klass = s.classes.find((c) => c.id === activity?.classId)
        const student = s.enrollments.find((e) => e.enrollmentId === thread.classEnrollmentId)
        return {
          institutionName: s.institutions.get(thread.institutionId)?.name ?? '',
          className: klass?.name ?? '',
          activityId: thread.assignmentId,
          activityTitle: activity?.content.title ?? '',
          messages: s.messages
            .filter((m) => m.threadId === thread.id)
            .sort((a, b) => b.cursorAt.localeCompare(a.cursorAt))
            .slice(0, limits.messages)
            .map(({ institutionId: _, ...m }) => ({
              ...m,
              authorName:
                m.authorKind === 'professor'
                  ? (s.members.get(`${thread.institutionId}:${m.authorUserId}`)?.name ?? null)
                  : (student?.name ?? null),
            })),
        }
      })
  }

  async familySchool(
    profileId: string,
    limits: { activities: number },
  ): Promise<FamilySchoolRecord[]> {
    const s = this.world.state
    return s.enrollments
      .filter((e) => e.profileId === profileId && e.status === 'ativa')
      .map((enrollment) => {
        const klass = s.classes.find(
          (c) => c.id === enrollment.classId && c.institutionId === enrollment.institutionId,
        )
        const school = s.institutions.get(enrollment.institutionId)
        const activities = s.students
          .filter(
            (row) =>
              row.classEnrollmentId === enrollment.enrollmentId &&
              row.institutionId === enrollment.institutionId,
          )
          .flatMap((row) => {
            const activity = s.activities.find(
              (a) => a.id === row.activityId && a.institutionId === row.institutionId,
            )
            if (!activity || (activity.status !== 'ativa' && activity.status !== 'encerrada'))
              return []
            return [
              {
                activityId: activity.id,
                content: { ...activity.content },
                status: activity.status === 'ativa' ? ('ativa' as const) : ('encerrada' as const),
                dueAt: activity.dueAt,
                mayContinueAtHome: activity.mayContinueAtHome,
                receivedAt: row.createdAt,
                endedAt: activity.endedAt,
              },
            ]
          })
          .sort((a, b) =>
            a.status === b.status
              ? (b.endedAt ?? b.receivedAt).localeCompare(a.endedAt ?? a.receivedAt)
              : a.status === 'ativa'
                ? -1
                : 1,
          )
          .slice(0, limits.activities)
        return {
          institutionName: school?.name ?? '',
          unitName: school?.unitName ?? null,
          className: klass?.name ?? '',
          grade: klass?.grade ?? 'ef5',
          teacherNames: (klass?.teacherIds ?? []).flatMap((userId) => {
            const name = s.members.get(`${enrollment.institutionId}:${userId}`)?.name
            return name ? [name] : []
          }),
          activeSince: enrollment.activatedAt,
          activities,
        }
      })
  }

  /** Marco B (B3): as atividades abertas da criança em casa (a régua do repositório real). */
  async learnerHomeActivities(
    profileId: string,
    limit: number,
  ): Promise<LearnerHomeActivityRecord[]> {
    const s = this.world.state
    const seen = new Set<string>()
    return s.enrollments
      .filter((e) => e.profileId === profileId && e.status === 'ativa')
      .flatMap((enrollment) => {
        const klass = s.classes.find(
          (c) => c.id === enrollment.classId && c.institutionId === enrollment.institutionId,
        )
        const school = s.institutions.get(enrollment.institutionId)
        return s.students
          .filter(
            (row) =>
              row.classEnrollmentId === enrollment.enrollmentId &&
              row.institutionId === enrollment.institutionId,
          )
          .flatMap((row) => {
            const activity = s.activities.find(
              (a) => a.id === row.activityId && a.institutionId === row.institutionId,
            )
            if (!activity) return []
            if (activity.status !== 'ativa' || seen.has(activity.id)) return []
            seen.add(activity.id)
            const threads = s.threads.filter(
              (t) =>
                t.assignmentId === activity.id && t.classEnrollmentId === enrollment.enrollmentId,
            )
            const unread = s.messages.filter(
              (m) =>
                threads.some((t) => t.id === m.threadId) &&
                m.authorKind === 'professor' &&
                m.readByStudentAt === null,
            ).length
            return [
              {
                activityId: activity.id,
                institutionName: school?.name ?? '',
                className: klass?.name ?? '',
                content: { ...activity.content },
                dueAt: activity.dueAt,
                mayContinueAtHome: activity.mayContinueAtHome,
                teacherName: activity.createdByName,
                unreadMessages: unread,
                receivedAt: row.createdAt,
              },
            ]
          })
      })
      .sort((a, b) =>
        a.dueAt === b.dueAt
          ? b.receivedAt.localeCompare(a.receivedAt)
          : a.dueAt === null
            ? 1
            : b.dueAt === null
              ? -1
              : a.dueAt.localeCompare(b.dueAt),
      )
      .slice(0, limit)
  }
}

/**
 * A borda de mentira: o vínculo no auth (ativo, a não ser quem está em `inactive`), o dono do
 * perfil, o conteúdo e as tentativas no Members (os mapas) e as evidências (a função).
 */
export class FakeActivitiesGateway {
  readonly inactive = new Set<string>()
  readonly owners = new Map<string, string>()
  readonly contents = new Map<string, Record<string, unknown>>()
  /** As aulas que o Members recusa com 409 (curso que não é das crianças, gravado). */
  readonly refused = new Set<string>()
  attempts: Record<string, unknown>[] = []
  evidence: ((body: LessonEvidenceCall) => unknown) | null = null
  down = false
  readonly calls: string[] = []

  async checkStaffLink(input: { userId: string; institutionId: string; role: string }) {
    this.calls.push(`link:${input.role}`)
    if (this.down) return { status: 502, body: null }
    return { status: 200, body: { active: !this.inactive.has(input.userId), links: [] } }
  }

  async profileOwnership(input: { accountId: string; profileId: string }): Promise<GatewayResult> {
    this.calls.push('ownership')
    if (this.down) return { status: 502, body: null }
    return { status: 200, body: { valid: this.owners.get(input.profileId) === input.accountId } }
  }

  /**
   * Revisão do lote F: a guarda de agora no Auth, por `userId:sessionId:profileId` → as permissões.
   * `guardianNow` é o relógio da decisão (vale 1 s); `guardianAnswer` troca a resposta (o Auth torto).
   */
  readonly guardians = new Map<string, readonly string[]>()
  guardianNow: () => Date = () => new Date()
  guardianAnswer: ((body: Record<string, unknown>) => unknown) | null = null

  async guardianAuthorization(input: GuardianAuthorizationRequest): Promise<GatewayResult> {
    this.calls.push(`guardian:${input.permission}`)
    if (this.down) return { status: 502, body: null }
    const key = `${input.actor.userId}:${input.actor.sessionId}:${input.profileId}`
    const allowed = (this.guardians.get(key) ?? []).includes(input.permission)
    const body = {
      actor: { userId: input.actor.userId, sessionId: input.actor.sessionId },
      profileId: input.profileId,
      permission: input.permission,
      allowed,
      authorizationVersion: allowed ? 1 : null,
      validUntil: new Date(this.guardianNow().getTime() + 1_000).toISOString(),
    }
    return { status: 200, body: this.guardianAnswer ? this.guardianAnswer(body) : body }
  }

  async resolveSchoolContent(ref: SchoolContentRef): Promise<GatewayResult> {
    this.calls.push(`content:${ref.kind}`)
    if (this.down) return { status: 502, body: null }
    const id = ref.kind === 'jornada_aula' ? ref.lessonId : ref.activityId
    if (this.refused.has(id))
      return {
        status: 409,
        body: { error: { code: 'SCHOOL_CONTENT_UNAVAILABLE', message: 'Recusada no Members.' } },
      }
    const content = this.contents.get(id)
    return content ? { status: 200, body: { content } } : { status: 404, body: null }
  }

  async schoolAttempts(input: {
    institutionId: string
    assignmentId: string
    profileIds: readonly string[]
  }): Promise<GatewayResult> {
    this.calls.push('attempts')
    if (this.down) return { status: 502, body: null }
    // A tentativa com `assignmentId` só vale para aquela atividade (a origem); sem ele, para todas.
    return {
      status: 200,
      body: {
        attempts: this.attempts.filter(
          (a) =>
            input.profileIds.includes(a.profileId as string) &&
            (a.assignmentId === undefined || a.assignmentId === input.assignmentId),
        ),
      },
    }
  }

  async lessonEvidence(input: LessonEvidenceCall): Promise<GatewayResult> {
    this.calls.push('evidence')
    if (this.down || !this.evidence) return { status: 502, body: null }
    return { status: 200, body: this.evidence(input) }
  }
}
