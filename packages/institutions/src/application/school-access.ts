import { ForbiddenError } from '@sistemazero/core/http'
import {
  institutionReceivesPeople,
  isCreatableInstitutionKind,
  type SchoolStaffRole,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import { InstitutionNotFoundError } from '../domain/institution'
import { type InstitutionsGateway, UpstreamUnavailableError } from '../domain/invitation'
import {
  SCHOOL_FORBIDDEN_MESSAGES,
  type SchoolActor,
  type SchoolInstitution,
  type SchoolSpaceRepository,
  type SchoolTenantTx,
  SchoolUnavailableError,
} from '../domain/school'

// Sistema Zero Escola (E2, separado no E3): quem entra no espaço da escola. Toda leitura e escrita
// roda numa transação do espaço que confere ANTES o convite aceito da pessoa com o papel (tirar da
// equipe vale na hora); as escritas conferem ainda o vínculo no auth, fora da transação. Os serviços
// do espaço (`InstitutionSchoolService`, `InstitutionSchoolStudentsService` e, no E4,
// `InstitutionSchoolActivitiesService`, com a transação dele) passam por aqui.

export const MANAGEMENT: readonly SchoolStaffRole[] = ['gestao']
export const ORGANIZERS: readonly SchoolStaffRole[] = ['gestao', 'coordenacao']
export const EVERYONE: readonly SchoolStaffRole[] = ['gestao', 'coordenacao', 'professor']

/** O mínimo que a transação do espaço precisa ter para a porta de entrada: ler a escola. */
export interface SchoolAccessTx {
  institution(): Promise<SchoolInstitution | null>
}

export interface SchoolAccessDeps<Tx extends SchoolAccessTx = SchoolTenantTx> {
  tenant: (institutionId: string) => SchoolSpaceRepository<Tx>
  gateway: Pick<InstitutionsGateway, 'checkStaffLink'>
  logger: Logger
}

/** O trabalho de uma transação do espaço, com o papel que vale (o mais alto ainda aceito). */
export type SchoolWork<T, Tx = SchoolTenantTx> = (
  tx: Tx,
  institution: SchoolInstitution,
  role: SchoolStaffRole,
) => Promise<T>

/**
 * A porta de entrada do espaço da escola. ⚠️ Nenhuma chamada HTTP dentro de transação: a
 * conferência do vínculo no auth vem antes.
 */
export class SchoolAccess<Tx extends SchoolAccessTx = SchoolTenantTx> {
  constructor(private readonly deps: SchoolAccessDeps<Tx>) {}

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
    work: SchoolWork<T, Tx>,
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
  read<T>(
    institutionId: string,
    actor: SchoolActor,
    roles: readonly SchoolStaffRole[],
    work: SchoolWork<T, Tx>,
  ): Promise<T> {
    if (!actor.roles.some((role) => roles.includes(role))) throw this.forbidden(roles)
    return this.run(institutionId, actor, actor.roles, roles, work)
  }

  /**
   * Multiplayer na escola: a leitura só pelos papéis de `allowed` (o mais alto deles ainda aceito
   * no banco). Quem também tem outro papel fora da lista (a gestão que dá aula) entra pelo da lista.
   */
  readAs<T>(
    institutionId: string,
    actor: SchoolActor,
    allowed: readonly SchoolStaffRole[],
    work: SchoolWork<T, Tx>,
  ): Promise<T> {
    const candidates = actor.roles.filter((role) => allowed.includes(role))
    if (!candidates.length) throw this.forbidden(allowed)
    return this.run(institutionId, actor, candidates, allowed, work)
  }

  /**
   * Multiplayer na escola: a escrita só pelos papéis de `allowed`, conferidos NA HORA no Auth (como
   * as outras escritas). `whilePaused` deixa a escola pausada passar (só para o que tira).
   */
  actAs<T>(
    institutionId: string,
    actor: SchoolActor,
    allowed: readonly SchoolStaffRole[],
    work: SchoolWork<T, Tx>,
    options: { whilePaused?: boolean } = {},
  ): Promise<T> {
    return this.writeAs(institutionId, actor, allowed, work, options)
  }

  /**
   * As escritas (gestão e coordenação): os papéis de organizar do cabeçalho conferidos NA HORA no
   * auth (fora da transação); dentro dela, vale o mais alto desses que o auth confirmou e que ainda
   * tem o convite aceito no banco, e a escola em uso (pausada ou encerrada só lê).
   */
  write<T>(institutionId: string, actor: SchoolActor, work: SchoolWork<T, Tx>): Promise<T> {
    return this.writeAs(institutionId, actor, ORGANIZERS, work)
  }

  /**
   * E4: as escritas de quem dá aula (a atividade da turma, os recados e a aula em sala). Todos os
   * papéis de escola do cabeçalho conferidos NA HORA no auth; dentro da transação, vale o mais alto
   * confirmado que ainda tem o convite aceito. Quem é professor só age nas turmas em que dá aula: o
   * serviço confere `class_teachers` na mesma transação.
   *
   * Revisão final: `whilePaused` deixa a escola pausada passar (o vínculo no Auth, o convite aceito
   * e o papel continuam conferidos). Só para o que tira ou recusa, nunca para o que publica: o
   * serviço decide, na transação, o que a escola pausada ainda faz (o mural da escola tira e recusa,
   * não aprova).
   */
  teach<T>(
    institutionId: string,
    actor: SchoolActor,
    work: SchoolWork<T, Tx>,
    options: { whilePaused?: boolean } = {},
  ): Promise<T> {
    return this.writeAs(institutionId, actor, EVERYONE, work, options)
  }

  /**
   * A2: as escritas só da gestão (convidar, reenviar e tirar pessoas da equipe pelo app Escola). O
   * papel de gestão do cabeçalho conferido NA HORA no auth; dentro da transação, o convite aceito de
   * gestão e a escola em uso.
   */
  manage<T>(institutionId: string, actor: SchoolActor, work: SchoolWork<T, Tx>): Promise<T> {
    return this.writeAs(institutionId, actor, MANAGEMENT, work)
  }

  private async writeAs<T>(
    institutionId: string,
    actor: SchoolActor,
    allowed: readonly SchoolStaffRole[],
    work: SchoolWork<T, Tx>,
    options: { whilePaused?: boolean } = {},
  ): Promise<T> {
    const candidates = actor.roles.filter((role) => allowed.includes(role))
    if (!candidates.length) throw this.forbidden(allowed)
    const confirmed = await this.linksInForce(institutionId, actor, candidates, allowed)
    return this.run(institutionId, actor, confirmed, allowed, async (tx, institution, role) => {
      const paused = options.whilePaused === true && institution.status === 'pausada'
      if (!institutionReceivesPeople(institution.status) && !paused)
        throw new SchoolUnavailableError()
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
    allowed: readonly SchoolStaffRole[],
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
    if (actor.roles.some((role) => !allowed.includes(role))) throw this.forbidden(allowed)
    throw new ForbiddenError(SCHOOL_FORBIDDEN_MESSAGES.leftTeam)
  }
}
