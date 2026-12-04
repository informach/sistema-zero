import { ForbiddenError } from '@sistemazero/core/http'
import {
  institutionReceivesPeople,
  isCreatableInstitutionKind,
  isHighSchoolGrade,
  isInstitutionGrade,
  isSchoolClassShift,
  isSchoolClassTeacherRole,
  isSchoolDay,
  isSchoolYearStatus,
  isSchoolZappyRule,
  normalizeSchoolClassName,
  normalizeSchoolYearLabel,
  SCHOOL_CLASS_MAX_STUDENTS,
  SCHOOL_CONTRACT_NOTICE_DAYS,
  type SchoolChargeSpaceView,
  type SchoolClassView,
  type SchoolContractSummaryView,
  type SchoolImplantationView,
  type SchoolStaffRole,
  type SchoolTeacherClassView,
  type SchoolUnitView,
  type SchoolYearView,
  type SchoolZappyRule,
  schoolYearTransitionAllowed,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { SCHOOL_MAX_TEACHERS, schoolMonthlyPrice } from '@sistemazero/core/school-pricing'
import { InstitutionNotFoundError } from '../domain/institution'
import { type InstitutionsGateway, UpstreamUnavailableError } from '../domain/invitation'
import {
  chargeSpaceView,
  moduleView,
  SCHOOL_FORBIDDEN_MESSAGES,
  type SchoolActor,
  type SchoolClassPatch,
  type SchoolClassRecord,
  SchoolConflictError,
  type SchoolInstitution,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolRowLock,
  type SchoolStaffPerson,
  type SchoolTenantRepository,
  type SchoolTenantTx,
  SchoolUnavailableError,
  type SchoolYearPatch,
  schoolClassView,
  schoolYearView,
  stepView,
  TeacherLimitError,
} from '../domain/school'

// Sistema Zero Escola, lote E2 (04/12/2026): o espaço da escola. A gestão lê a unidade, o contrato
// com as vagas e as cobranças e a implantação; a gestão e a coordenação organizam o ano letivo, as
// turmas e quem dá aula nelas; o professor lê as turmas dele (P1). Toda leitura e escrita roda numa
// transação do espaço que confere ANTES o convite aceito da pessoa com o papel (tirar da equipe vale
// na hora); as escritas conferem ainda o vínculo no auth.

const MANAGEMENT: readonly SchoolStaffRole[] = ['gestao']
const ORGANIZERS: readonly SchoolStaffRole[] = ['gestao', 'coordenacao']
const EVERYONE: readonly SchoolStaffRole[] = ['gestao', 'coordenacao', 'professor']

const MESSAGES = {
  year: 'Não encontramos este ano letivo nesta escola.',
  class: 'Não encontramos esta turma nesta escola.',
  person: 'Esta pessoa não faz parte da equipe da escola.',
  label: 'O nome do ano letivo precisa ter de 1 a 40 caracteres.',
  day: 'Use uma data de verdade, no formato AAAA-MM-DD.',
  yearDates: 'O fim do ano letivo vem depois do começo.',
  yearStatus: 'Um ano letivo novo começa planejado ou em andamento.',
  yearBack: 'Um ano letivo encerrado não volta, e o que está em andamento só pode ser encerrado.',
  yearClosed: 'Este ano letivo já foi encerrado.',
  className: 'O nome da turma precisa ter de 1 a 40 caracteres.',
  grade: 'Escolha o ano escolar da turma.',
  shift: 'Escolha o turno da turma.',
  capacity: `Cabem de 1 a ${SCHOOL_CLASS_MAX_STUDENTS} alunos por turma.`,
  capacityStudents: 'A turma já tem mais alunos do que isso.',
  zappy: 'Até o 9º ano, a conversa com o Zappy segue o ano escolar.',
  zappyRule: 'Escolha como fica a conversa com o Zappy.',
  classClosed: 'Esta turma já foi encerrada.',
  teacherRole: 'Só professores e a coordenação da escola dão aula numa turma.',
} as const

export interface SchoolServiceDeps {
  tenant: (institutionId: string) => SchoolTenantRepository
  gateway: Pick<InstitutionsGateway, 'checkStaffLink'>
  logger: Logger
  clock?: () => Date
}

export interface SchoolYearInput {
  label?: string
  startsOn?: string
  endsOn?: string
  status?: string
}

export interface SchoolClassInput {
  schoolYearId?: string
  name?: string
  grade?: string
  shift?: string
  capacity?: number
  zappyRule?: string | null
}

/** O trabalho de uma transação do espaço, com o papel que vale (o mais alto ainda aceito). */
type Work<T> = (
  tx: SchoolTenantTx,
  institution: SchoolInstitution,
  role: SchoolStaffRole,
) => Promise<T>

function capacityOf(value: unknown): number {
  if (!Number.isSafeInteger(value)) throw new SchoolInvalidError(MESSAGES.capacity)
  const capacity = value as number
  if (capacity < 1 || capacity > SCHOOL_CLASS_MAX_STUDENTS)
    throw new SchoolInvalidError(MESSAGES.capacity)
  return capacity
}

function zappyOf(value: string | null): SchoolZappyRule | null {
  if (value === null) return null
  if (!isSchoolZappyRule(value)) throw new SchoolInvalidError(MESSAGES.zappyRule)
  return value
}

function peopleMap(people: readonly SchoolStaffPerson[]): Map<string, SchoolStaffPerson> {
  return new Map(people.map((person) => [person.userId, person]))
}

/**
 * O espaço da escola (app Escola). ⚠️ Nenhuma chamada HTTP dentro de transação: a conferência do
 * vínculo no auth vem antes.
 */
export class InstitutionSchoolService {
  private readonly clock: () => Date

  constructor(private readonly deps: SchoolServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
  }

  /** A frase do 403 de quem não tem o papel que esta parte pede. */
  private forbidden(roles: readonly SchoolStaffRole[]): ForbiddenError {
    return new ForbiddenError(
      roles === MANAGEMENT
        ? SCHOOL_FORBIDDEN_MESSAGES.management
        : SCHOOL_FORBIDDEN_MESSAGES.organize,
    )
  }

  /**
   * Uma transação do espaço. Antes do trabalho, na mesma transação, o banco diz o papel que vale:
   * o mais alto de `candidates` que ainda tem o convite aceito (nenhum → 403 de quem saiu). Esse
   * papel precisa estar em `allowed`.
   */
  private async run<T>(
    institutionId: string,
    actor: SchoolActor,
    candidates: readonly SchoolStaffRole[],
    allowed: readonly SchoolStaffRole[],
    work: Work<T>,
  ): Promise<T> {
    const result = await this.deps
      .tenant(institutionId)
      .run({ userId: actor.userId, roles: candidates }, async (tx, role) => {
        if (!role) throw new ForbiddenError(SCHOOL_FORBIDDEN_MESSAGES.leftTeam)
        if (!allowed.includes(role)) throw this.forbidden(allowed)
        const institution = await tx.institution()
        if (!institution) throw new InstitutionNotFoundError()
        if (!isCreatableInstitutionKind(institution.kind))
          throw new ForbiddenError(SCHOOL_FORBIDDEN_MESSAGES.notAllowed)
        return work(tx, institution, role)
      })
    if (!result.ok) throw new ForbiddenError(SCHOOL_FORBIDDEN_MESSAGES.leftTeam)
    return result.value
  }

  /**
   * As leituras: um papel do cabeçalho precisa caber em `roles` (senão, 403 sem ir ao banco). Todos
   * os papéis do cabeçalho vão à conferência do banco: vale o mais alto ainda aceito, e o vínculo de
   * um papel encerrado não derruba o outro.
   */
  private read<T>(
    institutionId: string,
    actor: SchoolActor,
    roles: readonly SchoolStaffRole[],
    work: Work<T>,
  ): Promise<T> {
    if (!actor.roles.some((role) => roles.includes(role))) throw this.forbidden(roles)
    return this.run(institutionId, actor, actor.roles, roles, work)
  }

  /**
   * As escritas (gestão e coordenação): os papéis de organizar do cabeçalho conferidos NA HORA no
   * auth (fora da transação); dentro dela, vale o mais alto desses que o auth confirmou e que ainda
   * tem o convite aceito no banco, e a escola em uso (pausada ou encerrada só lê).
   */
  private async write<T>(institutionId: string, actor: SchoolActor, work: Work<T>): Promise<T> {
    const organizer = actor.roles.filter((role) => ORGANIZERS.includes(role))
    if (!organizer.length) throw this.forbidden(ORGANIZERS)
    const confirmed = await this.linksInForce(institutionId, actor, organizer)
    return this.run(institutionId, actor, confirmed, ORGANIZERS, async (tx, institution, role) => {
      if (!institutionReceivesPeople(institution.status)) throw new SchoolUnavailableError()
      return work(tx, institution, role)
    })
  }

  /**
   * Os papéis cujo vínculo está em vigor no auth agora, na mesma ordem (uma conferência por papel).
   * Nenhum → 403; o auth fora → 502.
   */
  private async linksInForce(
    institutionId: string,
    actor: SchoolActor,
    roles: readonly SchoolStaffRole[],
  ): Promise<SchoolStaffRole[]> {
    const results = await Promise.all(
      roles.map(async (role) => {
        const result = await this.deps.gateway.checkStaffLink({
          userId: actor.userId,
          institutionId,
          role,
        })
        const active = (result.body as { active?: unknown } | null)?.active
        return { status: result.status, active: typeof active === 'boolean' ? active : null }
      }),
    )
    // Sem resposta clara do auth (fora do ar ou sem `active`): 502, como antes.
    const failed = results.find((result) => result.status !== 200 || result.active === null)
    if (failed) {
      this.deps.logger.warn('institutions.school.link_check_failed', {
        institutionId,
        status: failed.status,
      })
      throw new UpstreamUnavailableError(SCHOOL_FORBIDDEN_MESSAGES.linkUpstream)
    }
    const confirmed = roles.filter((_, i) => results[i]?.active === true)
    if (confirmed.length) return confirmed
    this.deps.logger.info('institutions.school.link_not_in_force', {
      institutionId,
      actorId: actor.userId,
    })
    // Quem ainda tem outro papel na escola (o de professor) só não organiza; quem não tem, saiu.
    if (actor.roles.some((role) => !ORGANIZERS.includes(role))) throw this.forbidden(ORGANIZERS)
    throw new ForbiddenError(SCHOOL_FORBIDDEN_MESSAGES.leftTeam)
  }

  private async classViews(
    tx: SchoolTenantTx,
    records: readonly SchoolClassRecord[],
  ): Promise<SchoolClassView[]> {
    const ids = [...new Set(records.flatMap((record) => record.teacherIds))]
    const [people, contract, students] = await Promise.all([
      tx.staffPeople(ids),
      tx.contractInForce(),
      tx.studentsByClass(records.map((record) => record.id)),
    ])
    const ctx = { people: peopleMap(people), contract, students }
    return records.map((record) => schoolClassView(record, ctx))
  }

  private async classView(tx: SchoolTenantTx, record: SchoolClassRecord): Promise<SchoolClassView> {
    const [view] = await this.classViews(tx, [record])
    if (!view) throw new SchoolNotFoundError(MESSAGES.class)
    return view
  }

  private async findClass(
    tx: SchoolTenantTx,
    classId: string,
    lock?: SchoolRowLock,
  ): Promise<SchoolClassRecord> {
    const record = await tx.findClass(classId, lock)
    if (!record) throw new SchoolNotFoundError(MESSAGES.class)
    return record
  }

  // ── A unidade, o contrato, as cobranças e a implantação ───────────────────────────────────

  /** A visão da unidade: o nome, o ano em andamento e, para gestão e coordenação, vagas e equipe. */
  unit(institutionId: string, actor: SchoolActor): Promise<SchoolUnitView> {
    return this.read(institutionId, actor, EVERYONE, async (tx, institution, role) => {
      const years = await tx.years()
      const active = years.find((year) => year.status === 'ativo') ?? null
      const organizer = ORGANIZERS.includes(role)
      let seats: SchoolUnitView['seats'] = null
      let teachers: SchoolUnitView['teachers'] = null
      if (organizer) {
        const [contract, used, counts] = await Promise.all([
          tx.contractInForce(),
          tx.seatsUsed(),
          tx.teacherCounts(),
        ])
        seats = contract
          ? { contracted: contract.seats, used, free: Math.max(0, contract.seats - used) }
          : null
        teachers = { ...counts, max: contract?.maxTeachers ?? SCHOOL_MAX_TEACHERS }
      }
      return {
        institution: {
          id: institution.id,
          name: institution.name,
          unitName: institution.unitName,
          status: institution.status,
        },
        role,
        activeYear: active ? schoolYearView(active) : null,
        seats,
        teachers,
      }
    })
  }

  /** O contrato em vigor com as contas (G5): só a gestão. */
  contract(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ contract: SchoolContractSummaryView | null }> {
    return this.read(institutionId, actor, MANAGEMENT, async (tx) => {
      const contract = await tx.contractInForce()
      if (!contract) return { contract: null }
      const [seatsUsed, counts] = await Promise.all([tx.seatsUsed(), tx.teacherCounts()])
      return {
        contract: {
          id: contract.id,
          status: contract.status,
          seats: contract.seats,
          seatsUsed,
          seatsFree: Math.max(0, contract.seats - seatsUsed),
          maxTeachers: contract.maxTeachers,
          teachersActive: counts.active,
          teachersInvited: counts.invited,
          teachersFree: Math.max(0, contract.maxTeachers - counts.active - counts.invited),
          priceBands: contract.priceBands.map((band) => ({ ...band })),
          monthly: schoolMonthlyPrice(contract.seats, contract.priceBands),
          implantationCents: contract.implantationCents,
          startsOn: contract.startsOn,
          endsOn: contract.endsOn,
          noticeOn: contract.noticeOn,
          noticeDays: SCHOOL_CONTRACT_NOTICE_DAYS,
          modules: contract.modules.map(moduleView),
        },
      }
    })
  }

  /** As cobranças da escola (G5): só a gestão (a coordenação não vê cobranças). */
  charges(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ charges: SchoolChargeSpaceView[] }> {
    return this.read(institutionId, actor, MANAGEMENT, async (tx) => ({
      charges: (await tx.charges()).map(chargeSpaceView),
    }))
  }

  /** Os passos e os encontros da implantação (G2): gestão e coordenação. */
  implantation(institutionId: string, actor: SchoolActor): Promise<SchoolImplantationView> {
    return this.read(institutionId, actor, ORGANIZERS, async (tx) => {
      const steps = (await tx.steps()).map(stepView)
      return {
        steps,
        done: steps.filter((step) => step.doneAt !== null).length,
        total: steps.length,
      }
    })
  }

  // ── O ano letivo ──────────────────────────────────────────────────────────────────────────

  years(institutionId: string, actor: SchoolActor): Promise<{ years: SchoolYearView[] }> {
    return this.read(institutionId, actor, ORGANIZERS, async (tx) => ({
      years: (await tx.years()).map(schoolYearView),
    }))
  }

  async createYear(
    institutionId: string,
    input: SchoolYearInput,
    actor: SchoolActor,
  ): Promise<SchoolYearView> {
    const label = normalizeSchoolYearLabel(input.label ?? '')
    if (!label) throw new SchoolInvalidError(MESSAGES.label)
    if (!isSchoolDay(input.startsOn) || !isSchoolDay(input.endsOn))
      throw new SchoolInvalidError(MESSAGES.day)
    if (input.endsOn <= input.startsOn) throw new SchoolInvalidError(MESSAGES.yearDates)
    const status = input.status ?? 'planejado'
    if (status !== 'planejado' && status !== 'ativo')
      throw new SchoolInvalidError(MESSAGES.yearStatus)
    const startsOn = input.startsOn
    const endsOn = input.endsOn
    const year = await this.write(institutionId, actor, (tx) =>
      tx.createYear({ label, startsOn, endsOn, status }),
    )
    this.deps.logger.info('institutions.school.year_created', {
      institutionId,
      yearId: year.id,
      actorId: actor.userId,
    })
    return schoolYearView(year)
  }

  /**
   * Muda o nome, as datas ou a situação (planejado → em andamento → encerrado). Encerrar o ano
   * encerra as turmas ativas dele, na mesma transação. A linha do ano fica travada desde a leitura:
   * a turma criada ao mesmo tempo espera e depois vê o ano encerrado, ou entra antes e é encerrada
   * junto.
   */
  async updateYear(
    institutionId: string,
    yearId: string,
    input: SchoolYearInput,
    actor: SchoolActor,
  ): Promise<SchoolYearView> {
    const patch: SchoolYearPatch = {}
    if (input.label !== undefined) {
      const label = normalizeSchoolYearLabel(input.label)
      if (!label) throw new SchoolInvalidError(MESSAGES.label)
      patch.label = label
    }
    if (input.startsOn !== undefined) {
      if (!isSchoolDay(input.startsOn)) throw new SchoolInvalidError(MESSAGES.day)
      patch.startsOn = input.startsOn
    }
    if (input.endsOn !== undefined) {
      if (!isSchoolDay(input.endsOn)) throw new SchoolInvalidError(MESSAGES.day)
      patch.endsOn = input.endsOn
    }
    if (input.status !== undefined) {
      if (!isSchoolYearStatus(input.status)) throw new SchoolInvalidError(MESSAGES.yearStatus)
      patch.status = input.status
    }
    const year = await this.write(institutionId, actor, async (tx) => {
      const current = await tx.findYear(yearId, 'update')
      if (!current) throw new SchoolNotFoundError(MESSAGES.year)
      if (patch.status && !schoolYearTransitionAllowed(current.status, patch.status))
        throw new SchoolConflictError(MESSAGES.yearBack)
      if (current.status === 'encerrado' && Object.keys(patch).some((key) => key !== 'status'))
        throw new SchoolConflictError(MESSAGES.yearClosed)
      const startsOn = patch.startsOn ?? current.startsOn
      const endsOn = patch.endsOn ?? current.endsOn
      if (endsOn <= startsOn) throw new SchoolInvalidError(MESSAGES.yearDates)
      const updated = await tx.updateYear(yearId, patch)
      if (!updated) throw new SchoolNotFoundError(MESSAGES.year)
      if (patch.status === 'encerrado' && current.status !== 'encerrado')
        await tx.closeClassesOfYear(yearId, this.clock())
      return updated
    })
    this.deps.logger.info('institutions.school.year_updated', {
      institutionId,
      yearId,
      fields: Object.keys(patch),
      actorId: actor.userId,
    })
    return schoolYearView(year)
  }

  // ── As turmas ─────────────────────────────────────────────────────────────────────────────

  classes(
    institutionId: string,
    actor: SchoolActor,
    filter: { schoolYearId?: string } = {},
  ): Promise<{ classes: SchoolClassView[] }> {
    return this.read(institutionId, actor, ORGANIZERS, async (tx) => ({
      classes: await this.classViews(tx, await tx.classes(filter)),
    }))
  }

  /**
   * Cria a turma num ano letivo não encerrado desta escola. Até 40 alunos (40 sem dizer); a regra
   * do Zappy só no médio (sem dizer, vale a padrão do médio). O ano fica travado (`for share`) até o
   * fim: encerrar o ano ao mesmo tempo espera, e duas turmas no mesmo ano não se esperam.
   */
  async createClass(
    institutionId: string,
    input: SchoolClassInput,
    actor: SchoolActor,
  ): Promise<SchoolClassView> {
    const name = normalizeSchoolClassName(input.name ?? '')
    if (!name) throw new SchoolInvalidError(MESSAGES.className)
    const grade = input.grade
    if (!isInstitutionGrade(grade)) throw new SchoolInvalidError(MESSAGES.grade)
    const shift = input.shift
    if (!isSchoolClassShift(shift)) throw new SchoolInvalidError(MESSAGES.shift)
    const capacity =
      input.capacity === undefined ? SCHOOL_CLASS_MAX_STUDENTS : capacityOf(input.capacity)
    const zappyRule = zappyOf(input.zappyRule ?? null)
    if (zappyRule !== null && !isHighSchoolGrade(grade))
      throw new SchoolInvalidError(MESSAGES.zappy)
    const schoolYearId = input.schoolYearId?.toLowerCase() ?? ''
    const view = await this.write(institutionId, actor, async (tx) => {
      const year = await tx.findYear(schoolYearId, 'share')
      if (!year) throw new SchoolNotFoundError(MESSAGES.year)
      if (year.status === 'encerrado') throw new SchoolConflictError(MESSAGES.yearClosed)
      const created = await tx.createClass({
        schoolYearId,
        name,
        grade,
        shift,
        capacity,
        zappyRule,
      })
      return this.classView(tx, created)
    })
    this.deps.logger.info('institutions.school.class_created', {
      institutionId,
      classId: view.id,
      actorId: actor.userId,
    })
    return view
  }

  /** Muda o nome, o turno, até quantos alunos (nunca abaixo dos que já estão) e a regra do médio. */
  async updateClass(
    institutionId: string,
    classId: string,
    input: SchoolClassInput,
    actor: SchoolActor,
  ): Promise<SchoolClassView> {
    const patch: SchoolClassPatch = {}
    if (input.name !== undefined) {
      const name = normalizeSchoolClassName(input.name)
      if (!name) throw new SchoolInvalidError(MESSAGES.className)
      patch.name = name
    }
    if (input.shift !== undefined) {
      if (!isSchoolClassShift(input.shift)) throw new SchoolInvalidError(MESSAGES.shift)
      patch.shift = input.shift
    }
    if (input.capacity !== undefined) patch.capacity = capacityOf(input.capacity)
    if (input.zappyRule !== undefined) patch.zappyRule = zappyOf(input.zappyRule)
    const view = await this.write(institutionId, actor, async (tx) => {
      const current = await this.findClass(tx, classId)
      if (current.status === 'encerrada') throw new SchoolConflictError(MESSAGES.classClosed)
      if (
        patch.zappyRule !== undefined &&
        patch.zappyRule !== null &&
        !isHighSchoolGrade(current.grade)
      )
        throw new SchoolInvalidError(MESSAGES.zappy)
      if (patch.capacity !== undefined) {
        const students = (await tx.studentsByClass([classId])).get(classId) ?? 0
        if (patch.capacity < students) throw new SchoolConflictError(MESSAGES.capacityStudents)
      }
      const updated = await tx.updateClass(classId, patch)
      if (!updated) throw new SchoolConflictError(MESSAGES.classClosed)
      return this.classView(tx, updated)
    })
    this.deps.logger.info('institutions.school.class_updated', {
      institutionId,
      classId,
      fields: Object.keys(patch),
      actorId: actor.userId,
    })
    return view
  }

  /** Encerra a turma (já encerrada devolve igual). */
  async closeClass(
    institutionId: string,
    classId: string,
    actor: SchoolActor,
  ): Promise<SchoolClassView> {
    const view = await this.write(institutionId, actor, async (tx) => {
      const current = await this.findClass(tx, classId)
      if (current.status === 'encerrada') return this.classView(tx, current)
      const closed = await tx.closeClass(classId, this.clock())
      return this.classView(tx, closed ?? (await this.findClass(tx, classId)))
    })
    this.deps.logger.info('institutions.school.class_closed', {
      institutionId,
      classId,
      actorId: actor.userId,
    })
    return view
  }

  /**
   * Põe alguém da equipe da escola para dar aula na turma: convite aceito de professor ou de
   * coordenação. Professor novo nas turmas conta no limite do contrato (as pessoas distintas com
   * convite de professor aceito que dão aula), com a contagem travada. Repetir não muda nada.
   */
  async addTeacher(
    institutionId: string,
    classId: string,
    userId: string,
    actor: SchoolActor,
  ): Promise<SchoolClassView> {
    const teacherId = userId.toLowerCase()
    const view = await this.write(institutionId, actor, async (tx) => {
      // A turma travada (`for share`): encerrar a turma ou o ano ao mesmo tempo espera.
      const current = await this.findClass(tx, classId, 'share')
      if (current.status === 'encerrada') throw new SchoolConflictError(MESSAGES.classClosed)
      const person = await tx.staffPerson(teacherId)
      if (!person) throw new SchoolNotFoundError(MESSAGES.person)
      if (!person.roles.some(isSchoolClassTeacherRole))
        throw new SchoolInvalidError(MESSAGES.teacherRole)
      if (person.roles.includes('professor') && !current.teacherIds.includes(teacherId)) {
        await tx.lockTeachers()
        const contract = await tx.contractInForce()
        const max = contract?.maxTeachers ?? SCHOOL_MAX_TEACHERS
        const teaching = await tx.teachingProfessors()
        if (!teaching.includes(teacherId) && teaching.length >= max)
          throw new TeacherLimitError(max)
      }
      await tx.addTeacher(classId, teacherId)
      return this.classView(tx, await this.findClass(tx, classId))
    })
    this.deps.logger.info('institutions.school.teacher_added', {
      institutionId,
      classId,
      teacherId,
      actorId: actor.userId,
    })
    return view
  }

  /** Tira quem dá aula na turma (quem já não estava: devolve igual). */
  async removeTeacher(
    institutionId: string,
    classId: string,
    userId: string,
    actor: SchoolActor,
  ): Promise<SchoolClassView> {
    const teacherId = userId.toLowerCase()
    const view = await this.write(institutionId, actor, async (tx) => {
      const current = await this.findClass(tx, classId, 'share')
      if (current.status === 'encerrada') throw new SchoolConflictError(MESSAGES.classClosed)
      await tx.removeTeacher(classId, teacherId)
      return this.classView(tx, await this.findClass(tx, classId))
    })
    this.deps.logger.info('institutions.school.teacher_removed', {
      institutionId,
      classId,
      teacherId,
      actorId: actor.userId,
    })
    return view
  }

  /** As turmas em que a pessoa dá aula (P1 Minhas turmas): as ativas de anos não encerrados. */
  myClasses(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ classes: SchoolTeacherClassView[] }> {
    return this.read(institutionId, actor, EVERYONE, async (tx) => {
      const records = await tx.classesTaughtBy(actor.userId)
      const students = await tx.studentsByClass(records.map((record) => record.id))
      return {
        classes: records.map((record) => ({
          id: record.id,
          schoolYearId: record.schoolYearId,
          schoolYearLabel: record.schoolYearLabel,
          name: record.name,
          grade: record.grade,
          shift: record.shift,
          students: students.get(record.id) ?? 0,
        })),
      }
    })
  }
}
