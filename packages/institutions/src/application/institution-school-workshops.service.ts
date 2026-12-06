import {
  type SchoolEducatorDelegationInput,
  type SchoolEducatorDelegationView,
  type SchoolWorkshopAuthorityQuery,
  type SchoolWorkshopAuthorityView,
  type SchoolWorkshopLimits,
  schoolDelegationAuthorizing,
  schoolDelegationHoldsSeat,
  schoolDelegationStatus,
  schoolEducatorDelegationIssue,
  schoolEducatorDelegationOf,
} from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  type ContractRecord,
  type EducatorDelegationRecord,
  type SchoolActor,
  SchoolConflictError,
  SchoolInvalidError,
  SchoolNotFoundError,
  type SchoolTenantTx,
} from '../domain/school'
import { ORGANIZERS, SchoolAccess, type SchoolAccessDeps } from './school-access'

export const SCHOOL_WORKSHOPS_MESSAGES = {
  notContracted: 'A escola não tem as Oficinas no contrato em vigor.',
  notStaff: 'Escolha uma pessoa da equipe da escola.',
  classes: 'Confira as turmas: só as turmas ativas desta escola.',
  delegation: 'Não encontramos esta delegação em aberto nesta escola.',
  seats: (max: number) =>
    `O contrato tem até ${max} ${max === 1 ? 'educador' : 'educadores'} nas oficinas (monitores incluídos). Revogue uma delegação antes de conceder outra.`,
} as const

export interface SchoolWorkshopsServiceDeps extends SchoolAccessDeps {
  clock?: () => Date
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
