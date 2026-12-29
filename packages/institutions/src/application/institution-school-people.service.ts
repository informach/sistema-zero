import { type InstitutionPersonView, isSchoolStaffRole } from '@sistemazero/core/institutions'
import {
  InstitutionValidationError,
  type StaffActor,
  type TenantActingMember,
} from '../domain/institution'
import { InvitationNotFoundError } from '../domain/invitation'
import type { SchoolActor } from '../domain/school'
import type { InstitutionPeopleService } from './institution-people.service'
import { MANAGEMENT, ORGANIZERS, SchoolAccess, type SchoolAccessDeps } from './school-access'

/** A frase de quem tenta tirar a si mesma da equipe pelo app. */
export const SCHOOL_PEOPLE_SELF_REMOVAL =
  'Para sair da equipe, peça a outra pessoa da gestão ou à equipe do Sistema Zero.'
const INVALID_ROLE = 'Escolha a função: gestão, coordenação ou professor.'

export interface SchoolPeopleServiceDeps extends SchoolAccessDeps {
  people: Pick<InstitutionPeopleService, 'people' | 'invite' | 'resend' | 'revoke'>
}

/**
 * A2 do Sistema Zero Escola (G6 Equipe): a equipe da escola pelo app Escola. A gestão convida a
 * coordenação e os professores (e outra pessoa da gestão), reenvia, cancela o convite e tira pessoas
 * da equipe; a coordenação só lê a lista (para escolher quem dá aula nas turmas, G7). Tudo passa pela
 * mesma porta do espaço da escola (`SchoolAccess`: o convite aceito no banco e, nas escritas, o
 * vínculo em vigor no auth) e depois pelo `InstitutionPeopleService` de sempre, que guarda o limite
 * de professores do plano (409 `TEACHER_LIMIT`), o prazo de 14 dias e o e-mail do convite.
 *
 * Revisão da A2: a porta (`manage`) confere o vínculo no auth e o convite aceito de gestão numa
 * transação; a escrita do serviço de pessoas roda em outras (o e-mail e o auth ficam fora delas).
 * Por isso cada escrita vai com `actingAs` (a gestão de quem age): cada transação do serviço de
 * pessoas confere de novo, na mesma transação, o convite aceito de gestão. Quem é tirado da gestão
 * entre a porta e a escrita não convida, não reenvia e não tira ninguém (403).
 */
export class InstitutionSchoolPeopleService {
  private readonly access: SchoolAccess

  constructor(private readonly deps: SchoolPeopleServiceDeps) {
    this.access = new SchoolAccess(deps)
  }

  private staff(actor: SchoolActor): StaffActor {
    return { id: actor.userId, name: actor.name }
  }

  /** Quem age pela gestão: o convite aceito de gestão, conferido em cada transação da escrita. */
  private actingAs(actor: SchoolActor): TenantActingMember {
    return { userId: actor.userId, roles: MANAGEMENT }
  }

  /** As pessoas da escola, cada uma com a situação (gestão e coordenação). */
  async list(
    institutionId: string,
    actor: SchoolActor,
  ): Promise<{ people: InstitutionPersonView[] }> {
    await this.access.read(institutionId, actor, ORGANIZERS, async () => null)
    return { people: await this.deps.people.people(institutionId) }
  }

  /** Convida uma pessoa com a função da escola (só a gestão). */
  async invite(
    institutionId: string,
    input: { email: string; role: string },
    actor: SchoolActor,
  ): Promise<{ person: InstitutionPersonView; emailSent: boolean }> {
    if (!isSchoolStaffRole(input.role)) throw new InstitutionValidationError(INVALID_ROLE)
    await this.access.manage(institutionId, actor, async () => null)
    return this.deps.people.invite(institutionId, input, this.staff(actor), this.actingAs(actor))
  }

  /** Reenvia o convite que ainda não foi aceito (só a gestão). */
  async resend(
    institutionId: string,
    invitationId: string,
    actor: SchoolActor,
  ): Promise<{ person: InstitutionPersonView; emailSent: boolean }> {
    await this.access.manage(institutionId, actor, async () => null)
    return this.deps.people.resend(
      institutionId,
      invitationId,
      this.staff(actor),
      this.actingAs(actor),
    )
  }

  /**
   * Cancela o convite aberto ou tira a pessoa da equipe (só a gestão). Ninguém tira a si mesmo pelo
   * app: a gestão nunca fica sem quem a abriu.
   */
  async revoke(
    institutionId: string,
    invitationId: string,
    actor: SchoolActor,
  ): Promise<{ person: InstitutionPersonView }> {
    await this.access.manage(institutionId, actor, async () => null)
    const people = await this.deps.people.people(institutionId)
    const person = people.find((row) => row.invitationId === invitationId.toLowerCase())
    if (!person) throw new InvitationNotFoundError()
    if (person.userId && person.userId === actor.userId)
      throw new InstitutionValidationError(SCHOOL_PEOPLE_SELF_REMOVAL)
    return this.deps.people.revoke(
      institutionId,
      invitationId.toLowerCase(),
      this.staff(actor),
      this.actingAs(actor),
    )
  }
}

/** Os papéis de cada parte, para as rotas e os testes. */
export const SCHOOL_PEOPLE_ROLES = { read: ORGANIZERS, write: MANAGEMENT } as const
