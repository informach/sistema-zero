import { randomBytes } from 'node:crypto'
import { VersionSchema } from '@sistemazero/core/contracts'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  GuardianInvitationTokenSchema,
  IssueGuardianInvitationSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import type { z } from 'zod'
import { GuardianVersionConflictError } from '../../domain/family/family.errors'
import type { GuardianInvitationRepository } from '../../domain/ports/guardian-invitation-repository.port'
import { ParentReauthenticationRequiredError } from '../../domain/study-access/errors'

const issueSchema = IssueGuardianInvitationSchema
type IssueCommand = z.input<typeof issueSchema>

/** A sessão e a autenticação recente são resolvidas na mesma borda dos outros comandos parentais. */
export class GuardianInvitationService {
  constructor(
    private readonly repository: GuardianInvitationRepository,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

  async preview(actor: VerifiedActor, token: string) {
    this.assertParent(actor)
    const secret = GuardianInvitationTokenSchema.parse(token),
      preview = await this.repository.preview(actor, sha256Hex(secret))
    if (!preview) throw new ForbiddenError('Convite indisponível para esta conta.')
    return preview
  }

  async issue(actor: VerifiedActor, command: IssueCommand, recentAuthentication: boolean) {
    this.requireParent(actor, recentAuthentication)
    const parsed = issueSchema.parse(command)
    const permissions = [...parsed.permissions].sort()
    const requestHash = sha256Hex(JSON.stringify({ ...parsed, permissions }))
    const token = randomBytes(32).toString('base64url')
    const now = this.clock()
    const result = await this.repository.issue({
      ...parsed,
      permissions,
      requestHash,
      id: this.newId(),
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      tokenHash: sha256Hex(token),
      expiresAt: new Date(now.getTime() + 7 * 86_400_000),
    })
    if (result.outcome === 'conflict') throw new GuardianVersionConflictError()
    if (result.outcome === 'not_found')
      throw new ForbiddenError('Não foi possível emitir o convite.')
    // O retry informa a referência, sem produzir outro segredo para o mesmo comando.
    return {
      invitationId: result.invitationId,
      version: result.version,
      delivery: result.outcome === 'issued' ? { token } : null,
    }
  }

  async withdraw(
    actor: VerifiedActor,
    command: Readonly<{ invitationId: string; expectedVersion: number; requestId: string }>,
    recentAuthentication: boolean,
  ) {
    this.requireParent(actor, recentAuthentication)
    const result = await this.repository.withdraw({
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      invitationId: IdentityUuidSchema.parse(command.invitationId),
      expectedVersion: VersionSchema.parse(command.expectedVersion),
      requestId: IdentityUuidSchema.parse(command.requestId),
    })
    if (result.outcome === 'not_found')
      throw new ForbiddenError('Convite indisponível para esta conta.')
    if (result.outcome === 'conflict') throw new GuardianVersionConflictError()
    return { version: result.version }
  }

  async accept(
    actor: VerifiedActor,
    token: string,
    requestId: string,
    recentAuthentication: boolean,
  ) {
    this.requireParent(actor, recentAuthentication)
    const secret = GuardianInvitationTokenSchema.parse(token)
    const result = await this.repository.accept({
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      tokenHash: sha256Hex(secret),
      requestId: IdentityUuidSchema.parse(requestId),
    })
    if (result.outcome === 'unavailable')
      throw new ForbiddenError('Convite indisponível para esta conta.')
    return { profileId: result.profileId, authorizationVersion: result.authorizationVersion }
  }

  private requireParent(actor: VerifiedActor, recentAuthentication: boolean) {
    this.assertParent(actor)
    if (!recentAuthentication) throw new ParentReauthenticationRequiredError()
  }

  private assertParent(actor: VerifiedActor) {
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new ForbiddenError('Use a sessão do responsável.')
  }
}
