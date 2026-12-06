import { ForbiddenError } from '@sistemazero/core/http'
import {
  type SchoolEducatorDelegationInput,
  type SchoolEducatorDelegationView,
  type SchoolWorkshopAuthorityQuery,
  type SchoolWorkshopAuthorityView,
  type SchoolWorkshopCourseView,
  type SchoolWorkshopFormat,
  type SchoolWorkshopLimits,
  type SchoolWorkshopOfferingInput,
  type SchoolWorkshopOfferingPatch,
  type SchoolWorkshopOfferingView,
  schoolDelegationAuthorizing,
  schoolDelegationHoldsSeat,
  schoolDelegationStatus,
  schoolEducatorDelegationIssue,
  schoolEducatorDelegationOf,
  schoolWorkshopLessonsOf,
  schoolWorkshopOfferingIssue,
  schoolWorkshopOfferingPatchIssue,
} from '@sistemazero/core/institutions'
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
} from '../domain/school'
import type { SchoolWorkshopContentGateway } from '../domain/school-workshops'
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
  seats: (max: number) =>
    `O contrato tem até ${max} ${max === 1 ? 'educador' : 'educadores'} nas oficinas (monitores incluídos). Revogue uma delegação antes de conceder outra.`,
} as const

export interface SchoolWorkshopsServiceDeps extends SchoolAccessDeps {
  clock?: () => Date
  /** E-3: os cursos que a escola pode escolher, no Members (sem ele, a escolha responde 502). */
  content?: SchoolWorkshopContentGateway
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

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
