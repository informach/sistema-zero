import { ForbiddenError } from '@sistemazero/core/http'
import {
  type SchoolEducatorDelegationInput,
  type SchoolEducatorDelegationView,
  type SchoolWorkshopAuthorityQuery,
  type SchoolWorkshopAuthorityView,
  type SchoolWorkshopCourseView,
  type SchoolWorkshopFormat,
  type SchoolWorkshopLimits,
  type SchoolWorkshopMaterialization,
  type SchoolWorkshopOfferingInput,
  type SchoolWorkshopOfferingPatch,
  type SchoolWorkshopOfferingView,
  type SchoolWorkshopRescheduleInput,
  type SchoolWorkshopScheduleInput,
  type SchoolWorkshopScheduleView,
  schoolDelegationAuthorizing,
  schoolDelegationHoldsSeat,
  schoolDelegationStatus,
  schoolEducatorDelegationIssue,
  schoolEducatorDelegationOf,
  schoolWorkshopDayOf,
  schoolWorkshopLessonsOf,
  schoolWorkshopOfferingIssue,
  schoolWorkshopOfferingPatchIssue,
  schoolWorkshopRescheduleIssue,
  schoolWorkshopScheduleClash,
  schoolWorkshopScheduleHolds,
  schoolWorkshopScheduleIssue,
  schoolWorkshopStudentsFor,
} from '@sistemazero/core/institutions'
import {
  LIVE_EDUCATOR_ACTIONS,
  type LiveEducatorAction,
  type LiveSchoolWorkshopCommand,
  LiveSchoolWorkshopResultSchema,
} from '@sistemazero/core/live'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { UpstreamUnavailableError } from '../domain/invitation'
import {
  type ContractRecord,
  type EducatorDelegationRecord,
  type SchoolActor,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolTenantTx,
  type WorkshopOfferingRecord,
  type WorkshopScheduleRecord,
} from '../domain/school'
import type {
  SchoolWorkshopContentGateway,
  SchoolWorkshopLiveGateway,
} from '../domain/school-workshops'
import { EVERYONE, ORGANIZERS, SchoolAccess, type SchoolAccessDeps } from './school-access'

export const SCHOOL_WORKSHOPS_MESSAGES = {
  notContracted: 'A escola não tem as Oficinas no contrato em vigor.',
  notStaff: 'Escolha uma pessoa da equipe da escola.',
  classes: 'Confira as turmas: só as turmas ativas desta escola.',
  delegation: 'Não encontramos esta delegação em aberto nesta escola.',
  chooser:
    'Escolher o conteúdo das oficinas é da gestão, da coordenação ou de quem tem a delegação para isso.',
  offering: 'Não encontramos esta oficina nesta escola.',
  archived: 'Esta oficina está arquivada.',
  stale: 'A oficina mudou enquanto você editava. Abra de novo para ver a versão de agora.',
  course: 'Escolha um curso da lista.',
  scheduler:
    'Agendar as oficinas é da gestão, da coordenação ou de quem tem a delegação para agendar nesta turma.',
  schedule: 'Não encontramos esta agenda nesta escola.',
  notInForce: 'Esta agenda não está mais em vigor.',
  staleSchedule: 'A agenda mudou enquanto você editava. Abra de novo para ver a versão de agora.',
  livePending: 'Não conseguimos montar a turma da oficina agora. Tente de novo em instantes.',
  conductor:
    'Quem conduz precisa da delegação para conduzir esta turma neste formato até o último encontro.',
  scheduleClass: 'Escolha uma turma ativa desta escola.',
  seats: (max: number) =>
    `O contrato tem até ${max} ${max === 1 ? 'educador' : 'educadores'} nas oficinas (monitores incluídos). Revogue uma delegação antes de conceder outra.`,
} as const

export interface SchoolWorkshopsServiceDeps extends SchoolAccessDeps {
  clock?: () => Date
  /** E-3: os cursos que a escola pode escolher, no Members (sem ele, a escolha responde 502). */
  content?: SchoolWorkshopContentGateway
  /** E-5: a turma do live da agenda, no Members (sem ele, a agenda fica sem turma). */
  live?: SchoolWorkshopLiveGateway
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function scheduleView(record: WorkshopScheduleRecord): SchoolWorkshopScheduleView {
  return {
    id: record.id,
    offeringId: record.offeringId,
    offeringVersion: record.offeringVersion,
    offeringTitle: record.offeringTitle,
    format: record.format,
    classId: record.classId,
    conductorUserIds: [...record.conductorUserIds],
    encounters: record.encounters.map((encounter) => ({ ...encounter })),
    status: record.status,
    version: record.version,
    previousId: record.previousId,
    replacedById: record.replacedById,
    createdAt: record.createdAt,
    cancelledAt: record.cancelledAt,
    materialization: record.materialization ? structuredClone(record.materialization) : null,
    recordingRetentionDays: record.recordingRetentionDays,
  }
}

function offeringView(record: WorkshopOfferingRecord): SchoolWorkshopOfferingView {
  return {
    id: record.id,
    courseId: record.courseId,
    courseTitle: record.courseTitle,
    format: record.format,
    title: record.title,
    logistics: record.logistics,
    lessons: record.lessons.map((lesson) => ({ ...lesson })),
    version: record.version,
    status: record.status,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  }
}

/** As Oficinas do contrato em vigor (o módulo com os limites), ou `null`. */
function workshopsOf(
  contract: ContractRecord | null,
): { contract: ContractRecord; limits: SchoolWorkshopLimits } | null {
  const module = contract?.modules.find((item) => item.module === 'oficinas')
  return contract && module?.workshopLimits ? { contract, limits: module.workshopLimits } : null
}

/**
 * Oficinas da escola, E-2: a delegação de educador. A gestão ou a coordenação concede a uma pessoa
 * da equipe (convite aceito) as ações das oficinas, as turmas, os formatos e a vigência, dentro do
 * contrato (o teto de educadores por unidade, monitores incluídos, e os formatos contratados). Mudar
 * é revogar e conceder outra. Nenhuma delegação dá `staff` nem autoria de conteúdo.
 *
 * `authority` é a leitura que o Members faz a cada operação de uma oficina da escola: a delegação
 * ativa HOJE que autoriza a ação, na turma e no formato, de alguém que ainda está na equipe, com as
 * Oficinas no contrato em vigor. Revogar, vencer, sair da equipe ou o contrato acabar recusam na
 * próxima operação.
 */
export class InstitutionSchoolWorkshopsService {
  private readonly access: SchoolAccess
  private readonly clock: () => Date

  constructor(private readonly deps: SchoolWorkshopsServiceDeps) {
    this.access = new SchoolAccess(deps)
    this.clock = deps.clock ?? (() => new Date())
  }

  private today(): string {
    return saoPauloDayKey(this.clock())
  }

  private async views(
    tx: SchoolTenantTx,
    records: readonly EducatorDelegationRecord[],
  ): Promise<SchoolEducatorDelegationView[]> {
    const today = this.today()
    const people = await tx.staffPeople([...new Set(records.map((record) => record.userId))])
    const names = new Map(people.map((person) => [person.userId, person.name ?? '']))
    return records.map((record) => ({
      id: record.id,
      userId: record.userId,
      name: names.get(record.userId) ?? '',
      label: record.label,
      actions: [...record.actions],
      allClasses: record.allClasses,
      classIds: [...record.classIds],
      formats: [...record.formats],
      startsOn: record.startsOn,
      endsOn: record.endsOn,
      status: schoolDelegationStatus(record, today),
      createdAt: record.createdAt,
      revokedAt: record.revokedAt,
    }))
  }

  /** As delegações da escola e os limites das Oficinas (gestão e coordenação). */
  async list(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{
    delegations: SchoolEducatorDelegationView[]
    limits: SchoolWorkshopLimits | null
    educatorsInUse: number
  }> {
    return this.access.read(institutionId, actor, ORGANIZERS, async (tx) => {
      const records = await tx.delegations()
      const today = this.today()
      return {
        delegations: await this.views(tx, records),
        limits: workshopsOf(await tx.contractInForce())?.limits ?? null,
        educatorsInUse: new Set(
          records.filter((r) => schoolDelegationHoldsSeat(r, today)).map((r) => r.userId),
        ).size,
      }
    })
  }

  /** Concede a delegação (gestão e coordenação). */
  async grant(
    institutionId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<{ delegation: SchoolEducatorDelegationView }> {
    return this.access.write(institutionId, actor, async (tx) => {
      const workshops = workshopsOf(await tx.contractInForce())
      if (!workshops) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.notContracted)
      const today = this.today()
      const issue = schoolEducatorDelegationIssue(input, { ...workshops, today })
      if (issue) throw new SchoolInvalidError(issue)
      const delegation = schoolEducatorDelegationOf(
        input as SchoolEducatorDelegationInput,
        workshops,
      )
      const person = await tx.staffPerson(delegation.userId)
      if (!person?.roles.length) throw new SchoolInvalidError(SCHOOL_WORKSHOPS_MESSAGES.notStaff)
      for (const classId of delegation.classIds) {
        const found = await tx.findClass(classId)
        if (found?.status !== 'ativa')
          throw new SchoolInvalidError(SCHOOL_WORKSHOPS_MESSAGES.classes)
      }
      // Um de cada vez por escola: o teto de educadores e uma delegação em aberto por pessoa.
      await tx.lockDelegations()
      const current = await tx.delegations()
      const holding = new Set(
        current.filter((r) => schoolDelegationHoldsSeat(r, today)).map((r) => r.userId),
      )
      if (current.some((r) => r.userId === delegation.userId && !r.revokedAt))
        throw new SchoolConflictError(
          'Esta pessoa já tem uma delegação das oficinas. Revogue a atual antes de conceder outra.',
        )
      if (holding.size >= workshops.limits.educatorsPerUnit)
        throw new SchoolConflictError(
          SCHOOL_WORKSHOPS_MESSAGES.seats(workshops.limits.educatorsPerUnit),
        )
      const record = await tx.createDelegation({ ...delegation, createdBy: actor.userId })
      const [view] = await this.views(tx, [record])
      if (!view) throw new Error('delegação sem vista')
      return { delegation: view }
    })
  }

  /** Revoga a delegação em aberto (gestão e coordenação). Vale na próxima operação do Members. */
  async revoke(
    institutionId: string,
    delegationId: string,
    actor: SchoolActor,
  ): Promise<{ delegation: SchoolEducatorDelegationView }> {
    return this.access.write(institutionId, actor, async (tx) => {
      const record = await tx.revokeDelegation(delegationId, actor.userId, this.clock())
      if (!record) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.delegation)
      const [view] = await this.views(tx, [record])
      if (!view) throw new Error('delegação sem vista')
      return { delegation: view }
    })
  }

  // ── E-3: a escolha do conteúdo e a oferta ────────────────────────────────────────────────

  /**
   * Quem escolhe o conteúdo: a gestão e a coordenação; o professor, só com a delegação
   * `select_content` ativa hoje (no formato, quando há um).
   */
  private async requireChooser(
    tx: SchoolTenantTx,
    role: string,
    actor: SchoolActor,
    format: SchoolWorkshopFormat | null,
  ): Promise<void> {
    if (ORGANIZERS.includes(role as (typeof ORGANIZERS)[number])) return
    const grant = schoolDelegationAuthorizing(
      await tx.delegations(),
      { userId: actor.userId, action: 'select_content', classId: null, format },
      this.today(),
    )
    if (!grant) throw new ForbiddenError(SCHOOL_WORKSHOPS_MESSAGES.chooser)
  }

  private requireContent(): SchoolWorkshopContentGateway {
    if (!this.deps.content) throw new UpstreamUnavailableError()
    return this.deps.content
  }

  private async courseFromMembers(courseId: string): Promise<SchoolWorkshopCourseView | null> {
    const result = await this.requireContent().workshopCourse(courseId)
    if (result.status !== 200) throw new UpstreamUnavailableError()
    return ((result.body as { course?: SchoolWorkshopCourseView | null } | null)?.course ??
      null) as SchoolWorkshopCourseView | null
  }

  /** Os cursos que a escola pode escolher, só nos formatos do contrato. */
  async courses(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ courses: SchoolWorkshopCourseView[] }> {
    const formats = await this.access.read(institutionId, actor, EVERYONE, async (tx, _, role) => {
      const workshops = workshopsOf(await tx.contractInForce())
      if (!workshops) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.notContracted)
      await this.requireChooser(tx, role, actor, null)
      return workshops.limits.formats
    })
    // Fora da transação: a leitura no Members.
    const result = await this.requireContent().workshopCourses()
    if (result.status !== 200) throw new UpstreamUnavailableError()
    const all = ((result.body as { courses?: unknown } | null)?.courses ?? []) as
      | SchoolWorkshopCourseView[]
      | unknown
    if (!Array.isArray(all)) throw new UpstreamUnavailableError()
    return {
      courses: (all as SchoolWorkshopCourseView[])
        .map((course) => ({
          ...course,
          formats: course.formats.filter((format) => formats.includes(format)),
        }))
        .filter((course) => course.formats.length > 0),
    }
  }

  /** As ofertas da escola (com as arquivadas), das mais novas às mais antigas. */
  async offerings(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ offerings: SchoolWorkshopOfferingView[] }> {
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _, role) => {
      await this.requireChooser(tx, role, actor, null)
      return { offerings: (await tx.offerings()).map(offeringView) }
    })
  }

  /** Cria a oferta: o curso publicado, o formato, o título, as orientações e o recorte. */
  async createOffering(
    institutionId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<{ offering: SchoolWorkshopOfferingView }> {
    const courseId = (input as { courseId?: unknown } | null)?.courseId
    if (typeof courseId !== 'string' || !UUID.test(courseId))
      throw new SchoolInvalidError(SCHOOL_WORKSHOPS_MESSAGES.course)
    const course = await this.courseFromMembers(courseId.toLowerCase())
    return this.access.teach(institutionId, actor, async (tx, _, role) => {
      const workshops = workshopsOf(await tx.contractInForce())
      if (!workshops) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.notContracted)
      const format = (input as { format?: unknown }).format
      await this.requireChooser(
        tx,
        role,
        actor,
        typeof format === 'string' ? (format as SchoolWorkshopFormat) : null,
      )
      const issue = schoolWorkshopOfferingIssue(
        { ...(input as object), courseId: courseId.toLowerCase() },
        course,
        workshops.limits.formats,
      )
      if (issue || !course) throw new SchoolInvalidError(issue ?? SCHOOL_WORKSHOPS_MESSAGES.course)
      const offering = input as SchoolWorkshopOfferingInput
      const record = await tx.createOffering({
        courseId: course.courseId,
        courseTitle: course.title,
        format: offering.format,
        title: offering.title.trim(),
        logistics: offering.logistics.trim(),
        lessons: schoolWorkshopLessonsOf(offering.lessonIds, course),
        createdBy: actor.userId,
      })
      return { offering: offeringView(record) }
    })
  }

  /** Muda a oferta ativa na versão vista (o curso não muda). */
  async updateOffering(
    institutionId: string,
    offeringId: string,
    patch: unknown,
    actor: SchoolActor,
  ): Promise<{ offering: SchoolWorkshopOfferingView }> {
    const before = await this.access.read(institutionId, actor, EVERYONE, async (tx, _, role) => {
      await this.requireChooser(tx, role, actor, null)
      const found = await tx.findOffering(offeringId)
      if (!found) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.offering)
      return found
    })
    const course = await this.courseFromMembers(before.courseId)
    return this.access.teach(institutionId, actor, async (tx, _, role) => {
      const current = await tx.findOffering(offeringId)
      if (!current) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.offering)
      if (current.status !== 'ativa')
        throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.archived)
      const workshops = workshopsOf(await tx.contractInForce())
      if (!workshops) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.notContracted)
      const change = patch as SchoolWorkshopOfferingPatch
      // A autoridade vale no formato de agora e no novo.
      await this.requireChooser(tx, role, actor, current.format)
      if (typeof change?.format === 'string' && change.format !== current.format)
        await this.requireChooser(tx, role, actor, change.format)
      const issue = schoolWorkshopOfferingPatchIssue(patch, course, workshops.limits.formats)
      if (issue || !course) throw new SchoolInvalidError(issue ?? SCHOOL_WORKSHOPS_MESSAGES.course)
      const updated = await tx.updateOffering(offeringId, change.version, {
        ...(change.format !== undefined ? { format: change.format } : {}),
        ...(change.title !== undefined ? { title: change.title.trim() } : {}),
        ...(change.logistics !== undefined ? { logistics: change.logistics.trim() } : {}),
        ...(change.lessonIds !== undefined
          ? { lessons: schoolWorkshopLessonsOf(change.lessonIds, course) }
          : {}),
        updatedBy: actor.userId,
      })
      if (!updated) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.stale)
      return { offering: offeringView(updated) }
    })
  }

  /** Arquiva a oferta na versão vista (nunca apaga). */
  async archiveOffering(
    institutionId: string,
    offeringId: string,
    version: unknown,
    actor: SchoolActor,
  ): Promise<{ offering: SchoolWorkshopOfferingView }> {
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
      throw new SchoolInvalidError('Abra a oficina de novo antes de arquivar.')
    return this.access.teach(institutionId, actor, async (tx, _, role) => {
      const current = await tx.findOffering(offeringId)
      if (!current) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.offering)
      await this.requireChooser(tx, role, actor, current.format)
      if (current.status !== 'ativa')
        throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.archived)
      const updated = await tx.updateOffering(offeringId, version, {
        status: 'arquivada',
        updatedBy: actor.userId,
      })
      if (!updated) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.stale)
      return { offering: offeringView(updated) }
    })
  }

  // ── E-4: a agenda e a reserva ────────────────────────────────────────────────────────────

  /** Quem agenda: a gestão e a coordenação; o professor, com a delegação `schedule` na turma. */
  private async requireScheduler(
    tx: SchoolTenantTx,
    role: string,
    actor: SchoolActor,
    classId: string,
    format: SchoolWorkshopFormat,
  ): Promise<void> {
    if (ORGANIZERS.includes(role as (typeof ORGANIZERS)[number])) return
    const grant = schoolDelegationAuthorizing(
      await tx.delegations(),
      { userId: actor.userId, action: 'schedule', classId, format },
      this.today(),
    )
    if (!grant) throw new ForbiddenError(SCHOOL_WORKSHOPS_MESSAGES.scheduler)
  }

  /**
   * Cada pessoa que conduz: ainda na equipe e com a delegação `conduct` ativa hoje, na turma e no
   * formato, valendo até o dia do último encontro.
   */
  private async requireConductors(
    tx: SchoolTenantTx,
    conductorUserIds: readonly string[],
    classId: string,
    format: SchoolWorkshopFormat,
    lastEncounterDay: string,
  ): Promise<void> {
    const delegations = await tx.delegations()
    for (const userId of conductorUserIds) {
      const person = await tx.staffPerson(userId)
      const grant = schoolDelegationAuthorizing(
        delegations,
        { userId, action: 'conduct', classId, format },
        this.today(),
      )
      if (
        !person?.roles.length ||
        !grant ||
        (grant.endsOn !== null && grant.endsOn < lastEncounterDay)
      )
        throw new SchoolInvalidError(SCHOOL_WORKSHOPS_MESSAGES.conductor)
    }
  }

  /** A turma ativa e a lotação dela dentro do teto da oficina no formato. */
  private async requireClassFits(
    tx: SchoolTenantTx,
    classId: string,
    format: SchoolWorkshopFormat,
    limits: SchoolWorkshopLimits,
  ): Promise<void> {
    const found = await tx.findClass(classId)
    if (found?.status !== 'ativa')
      throw new SchoolInvalidError(SCHOOL_WORKSHOPS_MESSAGES.scheduleClass)
    const students = (await tx.studentsByClass([classId])).get(classId) ?? 0
    const ceiling = schoolWorkshopStudentsFor(limits, format)
    if (students > ceiling)
      throw new SchoolInvalidError(
        `A turma tem ${students} alunos e a oficina recebe até ${ceiling} por encontro.`,
      )
  }

  private lastDayOf(encounters: readonly { endsAt: string }[]): string {
    return schoolWorkshopDayOf(
      Math.max(...encounters.map((encounter) => Date.parse(encounter.endsAt))),
    )
  }

  /**
   * As agendas da escola: a gestão, a coordenação e quem agenda veem todas; quem só conduz vê as
   * em que conduz.
   */
  async schedules(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ schedules: SchoolWorkshopScheduleView[] }> {
    return this.access.read(institutionId, actor, EVERYONE, async (tx, _, role) => {
      const all = await tx.schedules()
      const organizes = ORGANIZERS.includes(role as (typeof ORGANIZERS)[number])
      const schedules =
        organizes ||
        schoolDelegationAuthorizing(
          await tx.delegations(),
          { userId: actor.userId, action: 'schedule', classId: null, format: null },
          this.today(),
        )
          ? all
          : all.filter((record) => record.conductorUserIds.includes(actor.userId))
      return { schedules: schedules.map(scheduleView) }
    })
  }

  /** Agenda a oferta para a turma: a reserva (salas, turma e pessoas) vence uma de cada vez. */
  async createSchedule(
    institutionId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<{ schedule: SchoolWorkshopScheduleView }> {
    const offeringId = (input as { offeringId?: unknown } | null)?.offeringId
    if (typeof offeringId !== 'string' || !UUID.test(offeringId))
      throw new SchoolInvalidError('Escolha a oficina.')
    return this.access
      .teach(institutionId, actor, async (tx, _, role) => {
        const workshops = workshopsOf(await tx.contractInForce())
        if (!workshops) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.notContracted)
        const offering = await tx.findOffering(offeringId.toLowerCase())
        if (!offering) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.offering)
        const issue = schoolWorkshopScheduleIssue(input, {
          offering: {
            status: offering.status,
            version: offering.version,
            format: offering.format,
            lessons: offering.lessons,
          },
          maxConductors: workshops.limits.educatorsPerUnit,
          firstDay: workshops.contract.startsOn,
          lastDay: workshops.limits.endsOn ?? workshops.contract.endsOn,
          now: this.clock().getTime(),
        })
        if (issue) throw new SchoolInvalidError(issue)
        const schedule = input as SchoolWorkshopScheduleInput
        const classId = schedule.classId.toLowerCase()
        const conductors = schedule.conductorUserIds.map((id) => id.toLowerCase())
        await this.requireScheduler(tx, role, actor, classId, offering.format)
        await this.requireClassFits(tx, classId, offering.format, workshops.limits)
        await this.requireConductors(
          tx,
          conductors,
          classId,
          offering.format,
          this.lastDayOf(schedule.encounters),
        )
        // Uma de cada vez por escola: o choque é lido e a reserva gravada sob a mesma trava.
        await tx.lockSchedules()
        const booked = (await tx.schedules()).filter((record) =>
          schoolWorkshopScheduleHolds(record.status),
        )
        const clash = schoolWorkshopScheduleClash(
          { classId, conductorUserIds: conductors, encounters: schedule.encounters },
          booked,
          workshops.limits.simultaneousRooms,
        )
        if (clash) throw new SchoolConflictError(clash)
        const record = await tx.createSchedule({
          offeringId: offering.id,
          offeringVersion: offering.version,
          offeringTitle: offering.title,
          format: offering.format,
          classId,
          conductorUserIds: conductors,
          encounters: schedule.encounters.map((encounter) => ({ ...encounter })),
          version: 1,
          previousId: null,
          createdBy: actor.userId,
          recordingRetentionDays: schedule.recordingRetentionDays ?? null,
        })
        return { schedule: scheduleView(record) }
      })
      .then((result) => this.afterWrite(institutionId, result))
  }

  /** Reagenda: uma agenda nova (datas ou quem conduz) e a anterior fica no histórico. */
  async reschedule(
    institutionId: string,
    scheduleId: string,
    input: unknown,
    actor: SchoolActor,
  ): Promise<{ schedule: SchoolWorkshopScheduleView }> {
    return this.access
      .teach(institutionId, actor, async (tx, _, role) => {
        const workshops = workshopsOf(await tx.contractInForce())
        if (!workshops) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.notContracted)
        const current = await tx.findSchedule(scheduleId)
        if (!current) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.schedule)
        await this.requireScheduler(tx, role, actor, current.classId, current.format)
        if (!schoolWorkshopScheduleHolds(current.status))
          throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.notInForce)
        const issue = schoolWorkshopRescheduleIssue(input, {
          lessonIds: current.encounters.map((encounter) => encounter.lessonId),
          format: current.format,
          maxConductors: workshops.limits.educatorsPerUnit,
          firstDay: workshops.contract.startsOn,
          lastDay: workshops.limits.endsOn ?? workshops.contract.endsOn,
          now: this.clock().getTime(),
        })
        if (issue) throw new SchoolInvalidError(issue)
        const change = input as SchoolWorkshopRescheduleInput
        if (change.version !== current.version)
          throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.staleSchedule)
        const conductors = change.conductorUserIds.map((id) => id.toLowerCase())
        await this.requireClassFits(tx, current.classId, current.format, workshops.limits)
        await this.requireConductors(
          tx,
          conductors,
          current.classId,
          current.format,
          this.lastDayOf(change.encounters),
        )
        await tx.lockSchedules()
        const booked = (await tx.schedules()).filter((record) =>
          schoolWorkshopScheduleHolds(record.status),
        )
        const clash = schoolWorkshopScheduleClash(
          { classId: current.classId, conductorUserIds: conductors, encounters: change.encounters },
          booked,
          workshops.limits.simultaneousRooms,
          current.id,
        )
        if (clash) throw new SchoolConflictError(clash)
        const record = await tx.createSchedule({
          offeringId: current.offeringId,
          offeringVersion: current.offeringVersion,
          offeringTitle: current.offeringTitle,
          format: current.format,
          classId: current.classId,
          conductorUserIds: conductors,
          encounters: change.encounters.map((encounter) => ({ ...encounter })),
          version: current.version + 1,
          previousId: current.id,
          createdBy: actor.userId,
          // E-8: ausente no pedido = mantém o que estava; `null` = deixa de gravar.
          recordingRetentionDays:
            change.recordingRetentionDays === undefined
              ? current.recordingRetentionDays
              : change.recordingRetentionDays,
        })
        if (!(await tx.markRescheduled(current.id, record.id)))
          throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.staleSchedule)
        return { schedule: scheduleView(record) }
      })
      .then((result) => this.afterWrite(institutionId, result))
  }

  /** Cancela a agenda em vigor na versão vista (nunca apaga). */
  async cancelSchedule(
    institutionId: string,
    scheduleId: string,
    version: unknown,
    actor: SchoolActor,
  ): Promise<{ schedule: SchoolWorkshopScheduleView }> {
    if (typeof version !== 'number' || !Number.isInteger(version) || version < 1)
      throw new SchoolInvalidError('Abra a agenda de novo antes de cancelar.')
    return this.access
      .teach(institutionId, actor, async (tx, _, role) => {
        const current = await tx.findSchedule(scheduleId)
        if (!current) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.schedule)
        await this.requireScheduler(tx, role, actor, current.classId, current.format)
        if (current.version !== version)
          throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.staleSchedule)
        const cancelled = await tx.cancelSchedule(scheduleId, actor.userId, this.clock())
        if (!cancelled) throw new SchoolConflictError(SCHOOL_WORKSHOPS_MESSAGES.notInForce)
        return { schedule: scheduleView(cancelled) }
      })
      .then((result) => this.afterWrite(institutionId, result))
  }

  // ── E-5: a turma do live da agenda ─────────────────────────────────────────────────────────

  /** Depois de gravar a agenda (fora da transação): a turma do live. Sem o Members, fica como está. */
  private async afterWrite(
    institutionId: string,
    result: { schedule: SchoolWorkshopScheduleView },
  ): Promise<{ schedule: SchoolWorkshopScheduleView }> {
    if (!this.deps.live) return result
    return { schedule: await this.syncSchedule(institutionId, result.schedule.id) }
  }

  /**
   * Leva a agenda ao Members: a agenda em vigor materializa (ou reagenda) a turma; a cancelada a
   * fecha. A leitura e a gravação do resultado são transações curtas; a chamada fica entre elas.
   * Members fora: `pending`, e a coordenação tenta de novo (`sync`).
   */
  private async syncSchedule(
    institutionId: string,
    scheduleId: string,
  ): Promise<SchoolWorkshopScheduleView> {
    const live = this.deps.live
    if (!live) throw new UpstreamUnavailableError()
    const read = await this.deps.tenant(institutionId).run(null, async (tx) => {
      const record = await tx.findSchedule(scheduleId)
      if (!record) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.schedule)
      // A primeira agenda da cadeia dá o id da turma no Members.
      const byId = new Map((await tx.schedules()).map((item) => [item.id, item]))
      let root = record
      for (
        let previous = byId.get(root.previousId ?? '');
        previous;
        previous = byId.get(previous.previousId ?? '')
      )
        root = previous
      if (record.status !== 'agendada') return { record, root, command: null }
      const offering = await tx.findOffering(record.offeringId)
      if (!offering) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.offering)
      const delegations = await tx.delegations()
      const people = await tx.staffPeople(record.conductorUserIds)
      const today = this.today()
      const conductors = record.conductorUserIds.map((userId) => {
        const grant = delegations.find(
          (item) => item.userId === userId && schoolDelegationStatus(item, today) === 'ativa',
        )
        const actions = (grant?.actions ?? ['conduct']).filter(
          (action): action is LiveEducatorAction =>
            (LIVE_EDUCATOR_ACTIONS as readonly string[]).includes(action),
        )
        return {
          userId,
          name: (people.find((person) => person.userId === userId)?.name ?? '').slice(0, 80),
          role: grant?.label ?? 'professor',
          actions: actions.length ? actions : (['conduct'] as LiveEducatorAction[]),
        }
      })
      const participants = (await tx.classStudentProfiles(record.classId)).map((student) => ({
        profileId: student.profileId,
        name: student.name.slice(0, 80),
      }))
      const command: LiveSchoolWorkshopCommand = {
        institutionId,
        classId: record.classId,
        offeringId: record.offeringId,
        rootScheduleId: root.id,
        scheduleId: record.id,
        scheduleVersion: record.version,
        courseId: offering.courseId,
        title: record.offeringTitle,
        format: record.format,
        conductors,
        encounters: record.encounters.map((encounter) => ({ ...encounter })),
        participants,
        // E-8: a gravação pedida pela escola; a turma só grava com a autorização de cada família.
        recordingPolicy: record.recordingRetentionDays
          ? { purpose: 'cohort_replay', retentionDays: record.recordingRetentionDays }
          : null,
      }
      return { record, root, command }
    })
    if (!read.ok) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.schedule)
    const { record, root, command } = read.value
    const at = this.clock().toISOString()
    let value: SchoolWorkshopMaterialization
    if (record.status === 'reagendada') return scheduleView(record)
    if (!command) {
      // A agenda cancelada: a turma fecha (404 = a turma nunca existiu).
      const result = await live.cancelSchoolWorkshop({
        institutionId,
        rootScheduleId: root.id,
        scheduleId: record.id,
      })
      value =
        result.status === 200 || result.status === 404
          ? {
              state: 'done',
              cohortId: record.materialization?.cohortId ?? null,
              reason: null,
              excludedProfileIds: [],
              at,
            }
          : {
              state: 'pending',
              cohortId: record.materialization?.cohortId ?? null,
              reason: SCHOOL_WORKSHOPS_MESSAGES.livePending,
              excludedProfileIds: [],
              at,
            }
    } else {
      const result = await live.materializeSchoolWorkshop(command)
      const parsed =
        result.status === 200 ? LiveSchoolWorkshopResultSchema.safeParse(result.body) : null
      value = !parsed?.success
        ? {
            state: 'pending',
            cohortId: null,
            reason: SCHOOL_WORKSHOPS_MESSAGES.livePending,
            excludedProfileIds: [],
            at,
          }
        : parsed.data.kind === 'materialized'
          ? {
              state: 'done',
              cohortId: parsed.data.cohortId,
              reason: null,
              excludedProfileIds: parsed.data.excluded.map((item) => item.profileId),
              sessions: parsed.data.sessions.map((item) => ({ ...item })),
              at,
            }
          : {
              state: 'refused',
              cohortId: null,
              reason: parsed.data.reason,
              excludedProfileIds: [],
              at,
            }
    }
    const saved = await this.deps
      .tenant(institutionId)
      .run(null, (tx) => tx.setMaterialization(record.id, value))
    const updated = saved.ok ? saved.value : null
    return scheduleView(updated ?? { ...record, materialization: value })
  }

  /** Tenta de novo levar a agenda ao Members (a coordenação, depois de `pending`). */
  async sync(
    institutionId: string,
    scheduleId: string,
    actor: SchoolActor,
  ): Promise<{ schedule: SchoolWorkshopScheduleView }> {
    await this.access.teach(institutionId, actor, async (tx, _, role) => {
      const current = await tx.findSchedule(scheduleId)
      if (!current) throw new SchoolNotFoundError(SCHOOL_WORKSHOPS_MESSAGES.schedule)
      await this.requireScheduler(tx, role, actor, current.classId, current.format)
    })
    return { schedule: await this.syncSchedule(institutionId, scheduleId) }
  }

  /**
   * A autoridade atual de uma pessoa numa oficina da escola (a rota interna do Members). Sem porta
   * de pessoa: quem pergunta é o serviço; a resposta vale para `query.userId`.
   */
  async authority(
    institutionId: string,
    query: SchoolWorkshopAuthorityQuery,
  ): Promise<SchoolWorkshopAuthorityView> {
    const denied: SchoolWorkshopAuthorityView = { allowed: false, delegationId: null }
    const result = await this.deps.tenant(institutionId).run(null, async (tx) => {
      const institution = await tx.institution()
      if (!institution) return denied
      const workshops = workshopsOf(await tx.contractInForce())
      if (!workshops) return denied
      const today = this.today()
      const last = workshops.limits.endsOn ?? workshops.contract.endsOn
      if (last && last < today) return denied
      if (query.format && !workshops.limits.formats.includes(query.format)) return denied
      const person = await tx.staffPerson(query.userId)
      if (!person?.roles.length) return denied
      if (query.classId) {
        const found = await tx.findClass(query.classId)
        if (found?.status !== 'ativa') return denied
      }
      const grant = schoolDelegationAuthorizing(await tx.delegations(), query, today)
      return grant ? { allowed: true, delegationId: grant.id } : denied
    })
    return result.ok ? result.value : denied
  }
}
