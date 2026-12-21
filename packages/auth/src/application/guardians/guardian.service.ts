import { InstantSchema, VersionSchema } from '@sistemazero/core/contracts'
import { ValidationError } from '@sistemazero/core/errors'
import {
  type FamilyPageRequest,
  FamilyPageRequestSchema,
  type VerifiedActor,
} from '@sistemazero/core/family-identity'
import {
  GuardianManagementRequestSchema,
  UpdateGuardianPermissionsSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import {
  FamilyStateConflictError,
  GuardianVersionConflictError,
} from '../../domain/family/family.errors'
import type { FamilyRepository } from '../../domain/ports/family-repository.port'
import { ProfileNotFoundError } from '../../domain/profile/profile.errors'
import { ParentReauthenticationRequiredError } from '../../domain/study-access/errors'
import { isRecentParentAuth } from '../../domain/study-access/policy'

/** O ator é produzido pela sessão verificada; estes métodos nunca recebem autoridade do body. */
export class GuardianService {
  constructor(
    private readonly families: FamilyRepository,
    private readonly clock: () => Date,
    /**
     * Multiplayer (5.5c): a guarda deste responsável sobre a criança acabou; as salas reconferem
     * a criança e os lugares em que ela entrou pelo aparelho dele (não espera nem falha).
     */
    private readonly multiplayerNotice?: (input: {
      guardianUserId: string
      profileId: string
    }) => void,
  ) {}

  async resolveParentSession(userId: string, sessionId: string) {
    const user = IdentityUuidSchema.safeParse(userId)
    const session = IdentityUuidSchema.safeParse(sessionId)
    if (!user.success || !session.success)
      throw new UnauthorizedError('Sessão do responsável inválida.')
    const now = this.clock()
    const resolved = await this.families.resolveParentSessionActor(user.data, session.data, now)
    if (!resolved) throw new UnauthorizedError('Entre novamente na área dos responsáveis.')
    return {
      actor: resolved.actor,
      recentAuthentication:
        resolved.authenticatedAt <= Math.floor(now.getTime() / 1000) &&
        isRecentParentAuth(resolved.authenticatedAt, now),
    }
  }

  async listFamilies(actor: VerifiedActor, page: FamilyPageRequest = { limit: 25, after: null }) {
    this.assertParent(actor)
    return this.families.listForUser(actor, this.clock(), FamilyPageRequestSchema.parse(page))
  }

  async listGuardedProfiles(
    actor: VerifiedActor,
    page: FamilyPageRequest = { limit: 25, after: null },
  ) {
    this.assertParent(actor)
    return this.families.listGuardedProfiles(
      actor,
      this.clock(),
      FamilyPageRequestSchema.parse(page),
    )
  }

  async readManagement(actor: VerifiedActor, input: unknown) {
    this.assertParent(actor)
    return this.families.readManagement(
      actor,
      GuardianManagementRequestSchema.parse(input),
      this.clock(),
    )
  }

  async createFamily(actor: VerifiedActor, requestId: string) {
    this.assertParent(actor)
    const familyId = IdentityUuidSchema.parse(requestId)
    const family = await this.families.createForPrincipal(actor, familyId)
    if (!family) throw new ForbiddenError('Não foi possível criar a família com estas informações.')
    return { family }
  }

  async prepareInitialFamily(actor: VerifiedActor, requestId: string, sessionExpiresAt: string) {
    this.assertParent(actor)
    const id = IdentityUuidSchema.parse(requestId)
    const expiration = InstantSchema.safeParse(sessionExpiresAt)
    if (!expiration.success || Date.parse(expiration.data) <= this.clock().getTime())
      throw new UnauthorizedError('Entre novamente na sua conta.')
    const result = await this.families.prepareInitialForPrincipal(actor, id, expiration.data)
    if (result.outcome === 'conflict') throw new FamilyStateConflictError()
    return { requestId: id, ...result }
  }

  async revokeCompanion(
    actor: VerifiedActor,
    command: Readonly<{
      profileId: string
      guardianUserId: string
      expectedVersion: number
      requestId: string
    }>,
    recentAuthentication: boolean,
  ) {
    this.assertParent(actor)
    if (!recentAuthentication) throw new ParentReauthenticationRequiredError()
    const result = await this.families.revokeCompanion({
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      profileId: IdentityUuidSchema.parse(command.profileId),
      guardianUserId: IdentityUuidSchema.parse(command.guardianUserId),
      expectedVersion: VersionSchema.parse(command.expectedVersion),
      requestId: IdentityUuidSchema.parse(command.requestId),
    })
    switch (result.outcome) {
      case 'revoked':
        this.multiplayerNotice?.({
          guardianUserId: command.guardianUserId,
          profileId: command.profileId,
        })
        return { authorizationVersion: result.authorizationVersion }
      case 'not_found':
        throw new ProfileNotFoundError()
      case 'version_conflict':
        throw new GuardianVersionConflictError()
      case 'principal_requires_transfer':
        throw new FamilyStateConflictError()
    }
  }

  /** F11 (Realizador, 12/12/2026): o principal muda o que quem acompanha pode fazer. */
  async updateCompanionPermissions(
    actor: VerifiedActor,
    command: Readonly<{
      profileId: string
      guardianUserId: string
      permissions: readonly string[]
      expectedVersion: number
      requestId: string
    }>,
    recentAuthentication: boolean,
  ) {
    this.assertParent(actor)
    if (!recentAuthentication) throw new ParentReauthenticationRequiredError()
    const body = UpdateGuardianPermissionsSchema.safeParse({
      permissions: command.permissions,
      expectedVersion: command.expectedVersion,
      requestId: command.requestId,
    })
    if (!body.success) throw new ValidationError('Escolha de uma a quatro permissões diferentes.')
    const result = await this.families.updateCompanionPermissions({
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      profileId: IdentityUuidSchema.parse(command.profileId),
      guardianUserId: IdentityUuidSchema.parse(command.guardianUserId),
      permissions: body.data.permissions,
      expectedVersion: body.data.expectedVersion,
      requestId: body.data.requestId,
    })
    switch (result.outcome) {
      case 'updated':
        return { authorizationVersion: result.authorizationVersion }
      case 'not_found':
        throw new ProfileNotFoundError()
      case 'version_conflict':
        throw new GuardianVersionConflictError()
      case 'principal_requires_transfer':
        throw new FamilyStateConflictError()
      case 'not_held':
        throw new ForbiddenError('Você só pode conceder o que você mesmo pode fazer.')
    }
  }

  private assertParent(actor: VerifiedActor): void {
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new ForbiddenError('Esta alteração exige a sessão do responsável.')
  }
}
