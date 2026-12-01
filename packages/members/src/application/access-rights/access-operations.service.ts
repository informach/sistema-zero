import {
  ACCESS_ACTIONS,
  AccessActionSchema,
  type ResourceRef,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import { InstantSchema } from '@sistemazero/core/contracts'
import { ValidationError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { z } from 'zod'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import {
  classifyLegacyRight,
  LEGACY_RIGHT_CLASSES,
  type LegacyRightClass,
} from '../../domain/access-rights/legacy-coverage'
import type { AccessRightsOperations } from '../../domain/ports/access-rights-operations.port'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'

const DAY = 86_400_000
/** Concessão manual é de homologação ou suporte: sempre com prazo, até o mesmo dia do ano seguinte. */

const Reason = z.string().trim().min(3).max(500)
const ManualResource = ResourceRefSchema.refine(
  (resource) => !['profile_native', 'created_work'].includes(resource.kind),
  { message: 'Recurso nativo ou trabalho próprio não recebe concessão manual.' },
)

export const ManualGrantInputSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  profileId: IdentityUuidSchema,
  resource: ManualResource,
  actions: z
    .array(AccessActionSchema)
    .min(1)
    .max(ACCESS_ACTIONS.length)
    .refine((actions) => new Set(actions).size === actions.length, 'Ação repetida.'),
  endsAt: InstantSchema,
  reason: Reason,
})
export type ManualGrantInput = z.infer<typeof ManualGrantInputSchema>

export const ManualRevokeInputSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  reason: Reason,
  cause: z.enum(['commercial_end', 'security_revoked']),
})
export type ManualRevokeInput = z.infer<typeof ManualRevokeInputSchema>

export const CoverageQuerySchema = z.strictObject({
  profileId: IdentityUuidSchema,
  resource: ResourceRefSchema,
  action: AccessActionSchema,
})

/**
 * Operação da equipe sobre direitos: concessão manual com prazo e motivo, revogação, estado do
 * perfil, explicação da cobertura (só licença), sombra e inventário dos direitos antigos.
 */
export class AccessOperationsService {
  constructor(
    private readonly deps: {
      operations: AccessRightsOperations
      rights: Pick<AccessRightsRepository, 'evidence'>
      clock: () => Date
      logger: Logger
    },
  ) {}

  async grantManual(actorUserId: string, input: ManualGrantInput) {
    const command = ManualGrantInputSchema.parse(input)
    const now = this.deps.clock()
    const endsAt = new Date(command.endsAt)
    const oneYear = new Date(now)
    oneYear.setUTCFullYear(oneYear.getUTCFullYear() + 1)
    if (endsAt.getTime() <= now.getTime() || endsAt.getTime() > oneYear.getTime())
      throw new ValidationError('O prazo da concessão manual deve terminar em até um ano.')
    return this.deps.operations.grantManual(
      {
        operationId: command.operationId,
        profileId: command.profileId,
        resource: command.resource as ResourceRef,
        actions: command.actions,
        startsAt: now,
        endsAt,
        reason: command.reason,
        actorUserId: IdentityUuidSchema.parse(actorUserId),
      },
      now,
    )
  }

  async revokeManual(actorUserId: string, sourceId: string, input: ManualRevokeInput) {
    const command = ManualRevokeInputSchema.parse(input)
    return this.deps.operations.revokeManual(
      {
        operationId: command.operationId,
        sourceId: IdentityUuidSchema.parse(sourceId),
        reason: command.reason,
        cause: command.cause,
        actorUserId: IdentityUuidSchema.parse(actorUserId),
      },
      this.deps.clock(),
    )
  }

  profileState(profileId: string) {
    return this.deps.operations.profileState(IdentityUuidSchema.parse(profileId))
  }

  /** Só a camada de licença; não informa identidade, admissão nem controles dos pais. */
  async coverage(input: z.infer<typeof CoverageQuerySchema>) {
    const selection = CoverageQuerySchema.parse(input)
    const result = licenseCoverage(
      selection,
      await this.deps.rights.evidence(selection),
      this.deps.clock(),
    )
    return result.state === 'covered'
      ? {
          state: result.state,
          authority: result.authority,
          sourceGrantIds: result.sourceGrantIds,
          validUntil: result.validUntil === null ? null : new Date(result.validUntil).toISOString(),
        }
      : { state: result.state }
  }

  shadowSummary(days = 7) {
    return this.deps.operations.shadowSummary(
      new Date(this.deps.clock().getTime() - Math.min(Math.max(days, 1), 30) * DAY),
    )
  }

  /** Inventário semântico (somente leitura) das matrículas ativas para a migração explícita. */
  async legacyInventory() {
    const groups = await this.deps.operations.legacyRightGroups(this.deps.clock())
    const totals = Object.fromEntries(
      LEGACY_RIGHT_CLASSES.map((name) => [name, { rights: 0, groups: 0 }]),
    ) as Record<LegacyRightClass, { rights: number; groups: number }>
    const classified = groups.map((group) => {
      const classe = classifyLegacyRight({
        accessType: group.accessType,
        courseRef: group.courseRef,
        sourceId: group.institution ? 'institution:' : '',
      })
      totals[classe].rights += group.rights
      totals[classe].groups += 1
      return { ...group, class: classe }
    })
    return { generatedAt: this.deps.clock().toISOString(), totals, groups: classified }
  }
}
