import {
  isAllowedSchoolClassAgeBand,
  isInstitutionGrade,
  isSchoolClassAgeBand,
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
  type SchoolTeacherClassView,
  type SchoolUnitView,
  type SchoolYearView,
  type SchoolZappyRule,
  schoolClassChoosesZappy,
  schoolRecordsDeleteAfter,
  schoolSeatsView,
  schoolYearTransitionAllowed,
  suggestedSchoolClassAgeBand,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { SCHOOL_MAX_TEACHERS, schoolMonthlyPrice } from '@sistemazero/core/school-pricing'
import { saoPauloDayKey } from '@sistemazero/core/time'
import type { InstitutionsGateway } from '../domain/invitation'
import {
  chargeSpaceView,
  moduleView,
  type SchoolActor,
  SchoolClassAgeBandTooHighError,
  type SchoolClassPatch,
  type SchoolClassRecord,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolRowLock,
  type SchoolStaffPerson,
  type SchoolTenantRepository,
  type SchoolTenantTx,
  type SchoolYearPatch,
  schoolClassView,
  schoolYearView,
  stepView,
  TeacherLimitError,
} from '../domain/school'
import { EVERYONE, MANAGEMENT, ORGANIZERS, SchoolAccess } from './school-access'
import type { SchoolLicenseSyncService } from './school-license-sync.service'

// Sistema Zero Escola, lote E2 (04/12/2026): o espaço da escola. A gestão lê a unidade, o contrato
// com as vagas e as cobranças e a implantação; a gestão e a coordenação organizam o ano letivo, as
// turmas e quem dá aula nelas; o professor lê as turmas dele (P1). Toda leitura e escrita passa pela
// `SchoolAccess` (uma transação do espaço que confere ANTES o convite aceito da pessoa com o papel;
// as escritas conferem ainda o vínculo no auth). E3: as vagas e os alunos por turma contam as
// matrículas na turma (`class_enrollments`); os alunos, a planilha e a matrícula moram no
// `InstitutionSchoolStudentsService`.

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
  zappy:
    'Só a turma da faixa Visionário escolhe a conversa com o Zappy; nas outras, a faixa decide.',
  zappyRule: 'Escolha como fica a conversa com o Zappy.',
  ageBand: 'Escolha a faixa etária da turma.',
  ranking: 'Diga se o ranking da turma aparece nos tablets.',
  rankingPast: 'O ano letivo desta turma já terminou: o ranking não muda mais.',
  ageBandPast: 'A faixa de uma turma de um ano letivo que já terminou não muda.',
  classClosed: 'Esta turma já foi encerrada.',
  teacherRole: 'Só professores e a coordenação da escola dão aula numa turma.',
  classStudents:
    'A turma ainda tem alunos. Mude os alunos de turma ou encerre as matrículas antes de encerrar a turma.',
} as const

export interface SchoolServiceDeps {
  tenant: (institutionId: string) => SchoolTenantRepository
  gateway: Pick<InstitutionsGateway, 'checkStaffLink'>
  logger: Logger
  clock?: () => Date
  /** E6: encerrar o ano solta as vagas dos alunos das turmas dele no Members. */
  licenses?: Pick<SchoolLicenseSyncService, 'yearClosing'>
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
  /** Trilhas por faixa: sem dizer, vale a faixa sugerida pelo ano escolar. */
  ageBand?: string
  rankingEnabled?: boolean
}

function rankingOf(value: unknown): boolean {
  if (typeof value !== 'boolean') throw new SchoolInvalidError(MESSAGES.ranking)
  return value
}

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
  private readonly access: SchoolAccess

  constructor(private readonly deps: SchoolServiceDeps) {
    this.clock = deps.clock ?? (() => new Date())
    this.access = new SchoolAccess(deps)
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
    return this.access.read(institutionId, actor, EVERYONE, async (tx, institution, role) => {
      const years = await tx.years()
      const active = years.find((year) => year.status === 'ativo') ?? null
      const organizer = ORGANIZERS.includes(role)
      let seats: SchoolUnitView['seats'] = null
      let teachers: SchoolUnitView['teachers'] = null
      if (organizer) {
        const [contract, used, counts] = await Promise.all([
          tx.contractInForce(),
          tx.seatCounts(),
          tx.teacherCounts(),
        ])
        seats = contract ? schoolSeatsView(contract.seats, used.used, used.reserved) : null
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
    return this.access.read(institutionId, actor, MANAGEMENT, async (tx) => {
      const contract = await tx.contractInForce()
      if (!contract) return { contract: null }
      const [seats, counts] = await Promise.all([tx.seatCounts(), tx.teacherCounts()])
      const view = schoolSeatsView(contract.seats, seats.used, seats.reserved)
      return {
        contract: {
          id: contract.id,
          status: contract.status,
          seats: contract.seats,
          seatsUsed: view.used,
          seatsReserved: view.reserved,
          seatsFree: view.free,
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
    return this.access.read(institutionId, actor, MANAGEMENT, async (tx) => ({
      charges: (await tx.charges()).map(chargeSpaceView),
    }))
  }

  /**
   * Os passos e os encontros da implantação (G2): gestão e coordenação. A3: o professor lê só os
   * encontros (a Formação, P9), com as contas feitas sobre eles.
   */
  implantation(institutionId: string, actor: SchoolActor): Promise<SchoolImplantationView> {
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _institution, role) => {
      const steps = (await tx.steps())
        .map(stepView)
        .filter((step) => ORGANIZERS.includes(role) || step.kind === 'encontro')
      return {
        steps,
        done: steps.filter((step) => step.doneAt !== null).length,
        total: steps.length,
      }
    })
  }

  // ── O ano letivo ──────────────────────────────────────────────────────────────────────────

  years(institutionId: string, actor: SchoolActor): Promise<{ years: SchoolYearView[] }> {
    return this.access.read(institutionId, actor, ORGANIZERS, async (tx) => ({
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
    const year = await this.access.write(institutionId, actor, (tx) =>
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
   * encerra as turmas ativas dele e, desde o E3, as matrículas abertas dessas turmas (`fim_do_ano`,
   * com os registros marcados para sair 90 dias depois do dia de hoje), na mesma transação. A linha
   * do ano fica travada desde a leitura: a turma criada ao mesmo tempo espera e depois vê o ano
   * encerrado, ou entra antes e é encerrada junto. A planilha das turmas (`exportYear`) é uma
   * leitura: a escola baixa antes (e, nos 90 dias, também depois).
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
    const write = () =>
      this.access.write(institutionId, actor, async (tx) => {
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
        if (patch.status === 'encerrado' && current.status !== 'encerrado') {
          const at = this.clock()
          await tx.closeClassesOfYear(yearId, at)
          await tx.endEnrollmentsOfYear(yearId, at, schoolRecordsDeleteAfter(saoPauloDayKey(at)))
        }
        return updated
      })
    // E6: fechar o ano solta as vagas no Members (lidas antes, conferidas depois).
    const year =
      patch.status === 'encerrado' && this.deps.licenses
        ? await this.deps.licenses.yearClosing(institutionId, yearId.toLowerCase(), write)
        : await write()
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
    return this.access.read(institutionId, actor, ORGANIZERS, async (tx) => ({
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
    const ageBand = input.ageBand === undefined ? suggestedSchoolClassAgeBand(grade) : input.ageBand
    if (!isSchoolClassAgeBand(ageBand)) throw new SchoolInvalidError(MESSAGES.ageBand)
    // Até uma faixa acima da sugerida pelo ano escolar (decisão de 07/12/2026, proteção do menor).
    if (!isAllowedSchoolClassAgeBand(grade, ageBand))
      throw new SchoolClassAgeBandTooHighError(grade)
    // A regra do Zappy pela faixa: só a turma Visionário escolhe (decisão de 07/12/2026).
    const zappyRule = zappyOf(input.zappyRule ?? null)
    if (zappyRule !== null && !schoolClassChoosesZappy(ageBand))
      throw new SchoolInvalidError(MESSAGES.zappy)
    const rankingEnabled = rankingOf(input.rankingEnabled ?? false)
    const schoolYearId = input.schoolYearId?.toLowerCase() ?? ''
    const view = await this.access.write(institutionId, actor, async (tx) => {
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
        ageBand,
        rankingEnabled,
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

  /**
   * Muda o nome, o turno, até quantos alunos (nunca abaixo dos que já estão: as matrículas abertas,
   * contadas com a trava das vagas da escola, a mesma de matricular) e a regra do médio.
   */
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
    if (input.ageBand !== undefined) {
      if (!isSchoolClassAgeBand(input.ageBand)) throw new SchoolInvalidError(MESSAGES.ageBand)
      patch.ageBand = input.ageBand
    }
    if (input.rankingEnabled !== undefined) patch.rankingEnabled = rankingOf(input.rankingEnabled)
    const view = await this.access.write(institutionId, actor, async (tx) => {
      if (patch.capacity !== undefined) await tx.lockSeats()
      // A faixa e a escolha do Zappy dependem uma da outra: a linha fica travada para duas mudanças
      // ao mesmo tempo não caírem no check do banco (500) em vez da régua daqui (400).
      const current = await this.findClass(
        tx,
        classId,
        patch.ageBand !== undefined || patch.zappyRule !== undefined ? 'update' : undefined,
      )
      if (current.status === 'encerrada') throw new SchoolConflictError(MESSAGES.classClosed)
      // Até uma faixa acima da sugerida pelo ano escolar da turma (o ano não muda depois de criada).
      // Só a faixa nova é conferida: a turma gravada antes fora do limite não quebra por mudar outra
      // coisa ou por repetir a própria faixa.
      if (
        patch.ageBand !== undefined &&
        patch.ageBand !== current.ageBand &&
        !isAllowedSchoolClassAgeBand(current.grade, patch.ageBand)
      )
        throw new SchoolClassAgeBandTooHighError(current.grade)
      // A faixa de quem já saiu da turma é o piso dele: depois do ano letivo, ela não muda mais.
      if (patch.ageBand !== undefined && patch.ageBand !== current.ageBand) {
        const year = await tx.findYear(current.schoolYearId, 'share')
        if (
          !year ||
          year.status === 'encerrado' ||
          (year.status === 'ativo' && year.endsOn < saoPauloDayKey(this.clock()))
        )
          throw new SchoolConflictError(MESSAGES.ageBandPast)
      }
      // A escolha do Zappy vale só na faixa Visionário: a turma que sai dela perde a escolha.
      const band = patch.ageBand ?? current.ageBand
      if (
        patch.zappyRule !== undefined &&
        patch.zappyRule !== null &&
        !schoolClassChoosesZappy(band)
      )
        throw new SchoolInvalidError(MESSAGES.zappy)
      if (!schoolClassChoosesZappy(band) && current.zappyRule !== null) patch.zappyRule = null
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

  /**
   * Trilhas por faixa (U3, prancha GE-Turma, aba Combinados): liga ou desliga o ranking da turma nos
   * tablets. Quem dá aula na turma também decide (só nas turmas dela; a de outra é como não
   * existir); a gestão e a coordenação, em todas. Nada mais da turma muda por aqui.
   */
  async setClassRanking(
    institutionId: string,
    classId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<SchoolClassView> {
    const enabled = rankingOf(
      typeof input === 'object' && input !== null ? (input as { enabled?: unknown }).enabled : null,
    )
    const view = await this.access.teach(institutionId, actor, async (tx, _institution, role) => {
      const current = await this.findClass(tx, classId)
      if (role === 'professor' && !current.teacherIds.includes(actor.userId))
        throw new SchoolNotFoundError(MESSAGES.class)
      if (current.status === 'encerrada') throw new SchoolConflictError(MESSAGES.classClosed)
      // A turma de um ano que já terminou não lê mais o ranking (409 na leitura): não liga também.
      const year = await tx.findYear(current.schoolYearId, 'share')
      if (
        !year ||
        year.status === 'encerrado' ||
        (year.status === 'ativo' && year.endsOn < saoPauloDayKey(this.clock()))
      )
        throw new SchoolConflictError(MESSAGES.rankingPast)
      if (current.rankingEnabled === enabled) return this.classView(tx, current)
      const updated = await tx.updateClass(classId, { rankingEnabled: enabled })
      if (!updated) throw new SchoolConflictError(MESSAGES.classClosed)
      return this.classView(tx, updated)
    })
    this.deps.logger.info('institutions.school.class_ranking_set', {
      institutionId,
      classId,
      enabled,
      actorId: actor.userId,
    })
    return view
  }

  /**
   * Encerra a turma (já encerrada devolve igual). Desde o E3, a turma com matrícula aberta não se
   * encerra: os alunos mudam de turma ou saem antes (no fim do ano, encerrar o ano encerra tudo). A
   * linha fica travada (`for update`): matricular na turma ao mesmo tempo espera e depois a vê
   * encerrada.
   */
  async closeClass(
    institutionId: string,
    classId: string,
    actor: SchoolActor,
  ): Promise<SchoolClassView> {
    const view = await this.access.write(institutionId, actor, async (tx) => {
      const current = await this.findClass(tx, classId, 'update')
      if (current.status === 'encerrada') return this.classView(tx, current)
      const students = (await tx.studentsByClass([classId])).get(classId) ?? 0
      if (students > 0) throw new SchoolConflictError(MESSAGES.classStudents)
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
    const view = await this.access.write(institutionId, actor, async (tx) => {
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
    const view = await this.access.write(institutionId, actor, async (tx) => {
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

  /**
   * As turmas em que a pessoa dá aula (P1 Minhas turmas): as ativas de anos não encerrados. A3: a
   * vista inteira de cada turma (a regra do Zappy, a Biblioteca Escolar do contrato em vigor e quem
   * dá aula junto), mais o nome do ano letivo.
   */
  myClasses(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ classes: SchoolTeacherClassView[] }> {
    return this.access.read(institutionId, actor, EVERYONE, async (tx) => {
      const records = await tx.classesTaughtBy(actor.userId)
      const views = await this.classViews(tx, records)
      return {
        classes: records.flatMap((record, index) => {
          const view = views[index]
          return view ? [{ ...view, schoolYearLabel: record.schoolYearLabel }] : []
        }),
      }
    })
  }
}
