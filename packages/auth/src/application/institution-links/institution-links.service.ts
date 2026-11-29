import { ValidationError } from '@sistemazero/core/errors'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import {
  type InstitutionGrade,
  InstitutionIdentityCommandSchema,
  type InstitutionIdentityReceipt,
  type InstitutionKind,
  type InstitutionLinkRole,
  isInstitutionLinkRole,
  linkRolesFor,
} from '@sistemazero/core/institutions'
import type { Logger } from '@sistemazero/core/logging'
import {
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
    private readonly logger: Logger,
  ) {}

  async applySource(input: unknown): Promise<InstitutionIdentityReceipt> {
    const parsed = InstitutionIdentityCommandSchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('Comando de origem institucional inválido')
    const command = parsed.data
    const scope = command.scope
    if (
      scope.subjectKind !== subjectKindForRole(scope.role) ||
      !linkRolesFor(scope.institutionKind).includes(scope.role) ||
      (scope.grade !== null && (scope.role !== 'aluno' || scope.institutionKind !== 'escola'))
    )
      throw new ValidationError('Papel ou sujeito da origem institucional inválido')
    if (command.state !== 'ended')
      await this.assertSubjectExists(scope.subjectId, scope.subjectKind)
    const receipt = await this.links.applySource(command, this.clock())
    this.logger.info('auth.institution_source.applied', {
      institutionId: scope.institutionId,
      sourceRef: receipt.sourceRef,
      version: receipt.version,
      state: receipt.state,
      active: receipt.active,
    })
    return receipt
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
