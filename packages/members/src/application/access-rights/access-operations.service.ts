import {
  ACCESS_ACTIONS,
  AccessActionSchema,
  type ResourceRef,
  ResourceRefSchema,
} from '@sistemazero/core/access-rights'
import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import type { StaffAccessRightsRequest } from '@sistemazero/core/staff'
import { z } from 'zod'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import {
  authorizeAccessRightsAdmin,
  StaffAccessRightsUnavailableError,
} from '../../domain/access-rights/admin-authorization'
import {
  classifyLegacyRight,
  LEGACY_RIGHT_CLASSES,
  type LegacyRightClass,
} from '../../domain/access-rights/legacy-coverage'
import {
  type LegacyMigrationInput,
  LegacyMigrationInputSchema,
} from '../../domain/access-rights/legacy-migration'
import type {
  AccessRightsOperations,
  FamilyAccessSourcesReader,
} from '../../domain/ports/access-rights-operations.port'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { LegacyEntitlementMigration } from '../../domain/ports/legacy-entitlement-migration.port'
import type { ScholarshipFamilyDirectory } from '../../domain/ports/scholarship-family-directory.port'
import type { StaffAccessRightsAuthority } from '../../domain/ports/staff-access-rights-authority.port'

export { LegacyMigrationInputSchema }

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
      admin?: StaffAccessRightsAuthority
      legacyMigration?: LegacyEntitlementMigration
      legacyFamilyBridge?: ScholarshipFamilyDirectory
      /** Ficha da família no admin: de onde vem o acesso da família. */
      familySources?: FamilyAccessSourcesReader
    },
  ) {}

  private authorize(
    actor: StaffAccessRightsRequest['actor'],
    action: StaffAccessRightsRequest['action'],
  ) {
    return authorizeAccessRightsAdmin(
      this.deps.admin,
      { purpose: 'access_rights_admin', actor, action },
      this.deps.clock,
    )
  }

  private async read<T>(
    actor: StaffAccessRightsRequest['actor'],
    work: () => Promise<T>,
  ): Promise<T> {
    const window = await this.authorize(actor, 'read'),
      result = await work()
    window.assertCurrent()
    return result
  }

  /** Migração explícita de matrícula existente; não aceita recurso, período ou dono do navegador. */
  async migrateLegacy(actor: StaffAccessRightsRequest['actor'], input: LegacyMigrationInput) {
    const command = LegacyMigrationInputSchema.parse(input)
    const startedAt = this.deps.clock().getTime()
    const window = await this.authorize(actor, 'migrate_legacy')
    if (!this.deps.legacyMigration || !this.deps.legacyFamilyBridge)
      throw new StaffAccessRightsUnavailableError()
    const assertCurrent = () => {
      const now = window.assertCurrent()
      if (!Number.isFinite(startedAt) || now < startedAt || now - startedAt >= 2_000)
        throw new StaffAccessRightsUnavailableError()
    }
    let records: Awaited<ReturnType<ScholarshipFamilyDirectory['resolve']>>
    try {
      records = await this.deps.legacyFamilyBridge.resolve(command.profileIds)
    } catch {
      throw new StaffAccessRightsUnavailableError()
    }
    assertCurrent()
    const result = await this.deps.legacyMigration.migrate({
      command,
      actorUserId: actor.userId,
      authorization: window.authorization,
      records,
      assertCurrent,
    })
    assertCurrent()
    return result
  }

  async grantManual(actor: StaffAccessRightsRequest['actor'], input: ManualGrantInput) {
    const command = ManualGrantInputSchema.parse(input)
    const window = await this.authorize(actor, 'grant_manual')
    const now = this.deps.clock()
    const endsAt = new Date(command.endsAt)
    return this.deps.operations.grantManual(
      {
        operationId: command.operationId,
        profileId: command.profileId,
        resource: command.resource as ResourceRef,
        actions: command.actions,
        startsAt: now,
        endsAt,
        reason: command.reason,
        actorUserId: actor.userId,
        authorization: window.authorization,
      },
      now,
    )
  }

  async revokeManual(
    actor: StaffAccessRightsRequest['actor'],
    sourceId: string,
    input: ManualRevokeInput,
  ) {
    const command = ManualRevokeInputSchema.parse(input)
    const window = await this.authorize(actor, 'revoke_manual')
    return this.deps.operations.revokeManual(
      {
        operationId: command.operationId,
        sourceId: IdentityUuidSchema.parse(sourceId),
        reason: command.reason,
        cause: command.cause,
        actorUserId: actor.userId,
        authorization: window.authorization,
      },
      this.deps.clock(),
    )
  }

  /** De onde vem o acesso de uma família (a mesma leitura autorizada do estado do perfil). */
  familyState(actor: StaffAccessRightsRequest['actor'], familyId: string) {
    const reader = this.deps.familySources
    if (!reader) throw new StaffAccessRightsUnavailableError()
    return this.read(actor, () => reader.familySources(IdentityUuidSchema.parse(familyId)))
  }

  profileState(actor: StaffAccessRightsRequest['actor'], profileId: string) {
    return this.read(actor, () =>
      this.deps.operations.profileState(IdentityUuidSchema.parse(profileId)),
    )
  }

  /** Só a camada de licença; não informa identidade, admissão nem controles dos pais. */
  async coverage(
    actor: StaffAccessRightsRequest['actor'],
    input: z.infer<typeof CoverageQuerySchema>,
  ) {
    const selection = CoverageQuerySchema.parse(input)
    return this.read(actor, async () => {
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
            validUntil:
              result.validUntil === null ? null : new Date(result.validUntil).toISOString(),
          }
        : { state: result.state }
    })
  }

  shadowSummary(actor: StaffAccessRightsRequest['actor'], days = 7) {
    return this.read(actor, () =>
      this.deps.operations.shadowSummary(
        new Date(this.deps.clock().getTime() - Math.min(Math.max(days, 1), 30) * DAY),
      ),
    )
  }

  /** Inventário semântico (somente leitura) das matrículas ativas para a migração explícita. */
  async legacyInventory(actor: StaffAccessRightsRequest['actor']) {
    return this.read(actor, async () => {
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
    })
  }
}
