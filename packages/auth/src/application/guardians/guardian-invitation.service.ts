import { randomBytes } from 'node:crypto'
import { VersionSchema } from '@sistemazero/core/contracts'
import { PROFILE_GUARDIAN_PERMISSIONS, type VerifiedActor } from '@sistemazero/core/family-identity'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { sha256Hex } from '@sistemazero/core/security'
import { z } from 'zod'
import { GuardianVersionConflictError } from '../../domain/family/family.errors'
import type { GuardianInvitationRepository } from '../../domain/ports/guardian-invitation-repository.port'
import { ParentReauthenticationRequiredError } from '../../domain/study-access/errors'

const issueSchema = z.strictObject({
  profileId: IdentityUuidSchema,
  recipientEmail: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  permissions: z
    .array(z.enum(PROFILE_GUARDIAN_PERMISSIONS))
    .min(1)
    .max(4)
    .refine((permissions) => new Set(permissions).size === permissions.length),
  requestId: IdentityUuidSchema,
  replaces: z
    .strictObject({ invitationId: IdentityUuidSchema, expectedVersion: VersionSchema })
    .nullable(),
})
type IssueCommand = z.input<typeof issueSchema>

/** A sessão e a autenticação recente são resolvidas na mesma borda dos outros comandos parentais. */
export class GuardianInvitationService {
  constructor(
    private readonly repository: GuardianInvitationRepository,
    private readonly clock: () => Date,
    private readonly newId: () => string,
  ) {}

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
    const secret = z
      .string()
      .regex(/^[A-Za-z0-9_-]{43}$/)
      .parse(token)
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
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new ForbiddenError('Use a sessão do responsável.')
    if (!recentAuthentication) throw new ParentReauthenticationRequiredError()
  }
}
