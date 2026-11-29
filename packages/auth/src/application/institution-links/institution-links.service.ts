import { ValidationError } from '@sistemazero/core/errors'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import {
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionLinkRole,
  isInstitutionGrade,
  isInstitutionKind,
  isInstitutionLinkRole,
  linkRolesFor,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
  InstitutionLinkNotFoundError,
  type InstitutionLinkRecord,
  type InstitutionLinkSubjectKind,
  isLinkInForce,
  subjectKindForRole,
} from '../../domain/institution-links/institution-link'
import type { InstitutionLinkRepository } from '../../domain/ports/institution-link-repository.port'
import type { ProfileRepository } from '../../domain/ports/profile-repository.port'
import type { UserRepository } from '../../domain/ports/user-repository.port'
import { ProfileNotFoundError } from '../../domain/profile/profile.errors'
import { UserNotFoundError } from '../../domain/user/user.errors'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)

export interface SaveInstitutionLinkCommand {
  subjectId: string
  subjectKind: InstitutionLinkSubjectKind
  institutionId: string
  institutionKind: InstitutionKind
  role: InstitutionLinkRole
  /** Ano escolar, só no aluno. Ausente: ao atualizar, o gravado continua; `null` apaga. */
  grade?: InstitutionGrade | null
  /**
   * `pending` = o aluno antes do bilhete do primeiro acesso. Ausente: ao criar `active`; ao
   * atualizar, o gravado continua (regravar o ano não ativa um aluno pendente).
   */
  status?: 'pending' | 'active'
  /** Ausente: ao criar vale agora; ao atualizar, o início gravado continua. */
  startsAt?: Date
  /** Fim já combinado (ex.: o contrato), no futuro. Ausente: o gravado continua; `null` tira. */
  endsAt?: Date | null
}

export interface CheckInstitutionLinkQuery {
  subjectId: string
  subjectKind?: InstitutionLinkSubjectKind
  institutionId: string
  role?: InstitutionLinkRole
}

/** O vínculo como sai das rotas internas (datas em ISO). */
export interface InstitutionLinkView {
  id: string
  subjectId: string
  subjectKind: InstitutionLinkSubjectKind
  institutionId: string
  institutionKind: InstitutionKind
  role: InstitutionLinkRole
  grade: InstitutionGrade | null
  status: InstitutionLinkRecord['status']
  startsAt: string
  endsAt: string | null
  createdAt: string
  updatedAt: string
}

export function toInstitutionLinkView(link: InstitutionLinkRecord): InstitutionLinkView {
  return {
    id: link.id,
    subjectId: link.subjectId,
    subjectKind: link.subjectKind,
    institutionId: link.institutionId,
    institutionKind: link.institutionKind,
    role: link.role,
    grade: link.grade,
    status: link.status,
    startsAt: link.startsAt.toISOString(),
    endsAt: link.endsAt?.toISOString() ?? null,
    createdAt: link.createdAt.toISOString(),
    updatedAt: link.updatedAt.toISOString(),
  }
}

/**
 * Gravar, encerrar e checar vínculos com instituições (Famílias e Escolas, lote 10). Quem chama
 * é o serviço `institutions` (S2S, pelas rotas `/auth/internal/institution-links`). O token só
 * leva o vínculo ativo e no prazo, relido a cada emissão (`AuthTokenService`): encerrar some na
 * renovação seguinte, em até 15 minutos; a checagem na hora não espera a renovação.
 */
export class InstitutionLinksService {
  constructor(
    private readonly links: InstitutionLinkRepository,
    private readonly users: UserRepository,
    private readonly profiles: ProfileRepository,
    private readonly clock: () => Date,
    private readonly newId: () => string,
    private readonly logger: Logger,
  ) {}

  async save(
    command: SaveInstitutionLinkCommand,
  ): Promise<{ link: InstitutionLinkView; created: boolean }> {
    assertUuid(command.subjectId, 'subjectId')
    assertUuid(command.institutionId, 'institutionId')
    if (!isInstitutionKind(command.institutionKind))
      throw new ValidationError('Tipo de instituição inválido')
    if (!isInstitutionLinkRole(command.role)) throw new ValidationError('Papel inválido')
    if (!linkRolesFor(command.institutionKind).includes(command.role))
      throw new ValidationError('Este papel não existe neste tipo de instituição')
    if (command.subjectKind !== subjectKindForRole(command.role)) {
      throw new ValidationError(
        command.role === 'aluno'
          ? 'O vínculo de aluno é sempre de um perfil'
          : 'O vínculo de quem trabalha na instituição é sempre de uma conta',
      )
    }
    const grade = command.grade
    if (
      grade !== undefined &&
      grade !== null &&
      (command.role !== 'aluno' || !isInstitutionGrade(grade))
    )
      throw new ValidationError('Ano escolar só no vínculo de aluno, e do vocabulário')
    const status = command.status
    if (status !== undefined && status !== 'pending' && status !== 'active')
      throw new ValidationError('Um vínculo novo começa pendente ou ativo')

    const now = this.clock()
    const startsAt = command.startsAt
    const endsAt = command.endsAt
    // O fim contra o início GRAVADO (pedido sem `startsAt`) quem confere é o CHECK do banco.
    if (endsAt) {
      const floor = Math.max(now.getTime(), startsAt?.getTime() ?? 0)
      if (endsAt.getTime() <= floor)
        throw new ValidationError('O fim do vínculo precisa ser depois do início e de agora')
    }

    const subjectId = command.subjectId.toLowerCase()
    await this.assertSubjectExists(subjectId, command.subjectKind)

    const { link, created } = await this.links.save({
      id: this.newId(),
      subjectId,
      subjectKind: command.subjectKind,
      institutionId: command.institutionId.toLowerCase(),
      institutionKind: command.institutionKind,
      role: command.role,
      grade,
      status,
      startsAt,
      endsAt,
      now,
    })
    this.logger.info('auth.institution_link.saved', {
      linkId: link.id,
      subjectKind: link.subjectKind,
      subjectId: link.subjectId,
      institutionId: link.institutionId,
      role: link.role,
      status: link.status,
      created,
    })
    return { link: toInstitutionLinkView(link), created }
  }

  /** Encerra o vínculo. Idempotente: repetir devolve o já encerrado, sem mudar a data. */
  async end(id: string): Promise<InstitutionLinkView> {
    assertUuid(id, 'id')
    const link = await this.links.end(id.toLowerCase(), this.clock())
    if (!link) throw new InstitutionLinkNotFoundError()
    this.logger.info('auth.institution_link.ended', {
      linkId: link.id,
      subjectKind: link.subjectKind,
      subjectId: link.subjectId,
      institutionId: link.institutionId,
      role: link.role,
    })
    return toInstitutionLinkView(link)
  }

  /**
   * Checar na hora (sem esperar a renovação do token): há vínculo ativo e no prazo, de um
   * sujeito que ainda pode usá-lo (conta ativa; perfil não arquivado)?
   */
  async check(
    query: CheckInstitutionLinkQuery,
  ): Promise<{ active: boolean; links: InstitutionLinkView[] }> {
    assertUuid(query.subjectId, 'subjectId')
    assertUuid(query.institutionId, 'institutionId')
    if (query.role !== undefined && !isInstitutionLinkRole(query.role))
      throw new ValidationError('Papel inválido')
    const at = this.clock()
    const found = (
      await this.links.findInForce({
        subjectId: query.subjectId.toLowerCase(),
        subjectKind: query.subjectKind,
        institutionId: query.institutionId.toLowerCase(),
        role: query.role,
        at,
      })
    ).filter((link) => isLinkInForce(link, at))
    const usable: typeof found = []
    for (const link of found) {
      if (await this.subjectUsable(link.subjectId, link.subjectKind)) usable.push(link)
    }
    return { active: usable.length > 0, links: usable.map(toInstitutionLinkView) }
  }

  /** Conta ativa; perfil ativo (arquivar é para sempre e já encerra os vínculos). */
  private async subjectUsable(id: string, kind: InstitutionLinkSubjectKind): Promise<boolean> {
    if (kind === 'account') return (await this.users.findById(id))?.isActive() === true
    return (await this.profiles.findById(id))?.status === 'active'
  }

  /** A conta existe; o perfil existe e não foi arquivado. → 404 */
  private async assertSubjectExists(id: string, kind: InstitutionLinkSubjectKind): Promise<void> {
    if (kind === 'account') {
      if (!(await this.users.findById(id))) throw new UserNotFoundError()
      return
    }
    const profile = await this.profiles.findById(id)
    if (profile?.status !== 'active') throw new ProfileNotFoundError()
  }
}

function assertUuid(value: string, field: string): void {
  if (!UUID.test(value)) throw new ValidationError(`${field} precisa ser um UUID`)
}
