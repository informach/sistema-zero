import { randomBytes } from 'node:crypto'
import { DomainError } from '@sistemazero/core/errors'
import type { VerifiedActor } from '@sistemazero/core/family-identity'
import {
  AcceptFamilyAdultInvitationSchema,
  AdultPublicIdentitiesRequestSchema,
  FamilyAdultInvitationTokenSchema,
  FamilyExitCommandSchema,
  IssueFamilyAdultInvitationSchema,
  ModerateAdultNicknameSchema,
  ReviewFamilyExitSchema,
  UpdateAdultPublicIdentitySchema,
  WithdrawFamilyAdultInvitationSchema,
} from '@sistemazero/core/family-membership'
import { ForbiddenError } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { Logger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { saoPauloDayKey } from '@sistemazero/core/time'
import {
  AdultNicknameRefusedError,
  AdultPublicIdentityConflictError,
  FamilyInvitationRefusedError,
  FamilyInvitationUnavailableError,
  FamilyMembershipNotFoundError,
  FamilyPrincipalExitError,
} from '../../domain/family/family-membership'
import type { FamilyMembershipRepository } from '../../domain/ports/family-membership-repository.port'
import type { MessagingClient } from '../../domain/ports/messaging-client.port'
import { ParentReauthenticationRequiredError } from '../../domain/study-access/errors'

export const FAMILY_ADULT_INVITATION_TEMPLATE = 'family-adult-invitation'

class FamilyCommandConflictError extends DomainError {
  readonly code = 'FAMILY_STATE_CONFLICT'
  constructor() {
    super('A família mudou enquanto você respondia. Atualize para continuar.')
  }
}

/**
 * Pertença adulta, apelido e saídas do app Família. O ator vem da sessão verificada pelo Auth
 * (adulta do Kids ou regular própria); o corpo só escolhe o comando.
 */
export class FamilyMembershipService {
  constructor(
    private readonly repository: FamilyMembershipRepository,
    private readonly messaging: MessagingClient,
    private readonly options: Readonly<{
      familiaUrl: string
      newId: () => string
      logger?: Pick<Logger, 'error'>
    }>,
  ) {}

  readPublicIdentity(actor: VerifiedActor) {
    this.assertAdult(actor)
    return this.repository.readPublicIdentity(actor)
  }

  async savePublicIdentity(actor: VerifiedActor, input: unknown) {
    this.assertAdult(actor)
    const command = UpdateAdultPublicIdentitySchema.parse(input)
    const result = await this.repository.savePublicIdentity(actor, {
      userId: actor.actorId,
      ...command,
    })
    switch (result.outcome) {
      case 'saved':
        return result.view
      case 'refused':
        throw new AdultNicknameRefusedError(result.message)
      case 'conflict':
        throw new AdultPublicIdentityConflictError()
      case 'not_found':
        throw new ForbiddenError('Entre novamente para continuar.')
    }
  }

  async readMembership(actor: VerifiedActor, familyId: string) {
    this.assertAdult(actor)
    const view = await this.repository.readMembership(actor, IdentityUuidSchema.parse(familyId))
    if (!view) throw new FamilyMembershipNotFoundError()
    return view
  }

  async issueInvitation(
    actor: VerifiedActor,
    familyId: string,
    input: unknown,
    recentAuthentication: boolean,
  ) {
    this.requireRecent(actor, recentAuthentication)
    const command = IssueFamilyAdultInvitationSchema.parse(input)
    const family = IdentityUuidSchema.parse(familyId)
    const token = randomBytes(32).toString('base64url')
    const result = await this.repository.issueInvitation({
      id: this.options.newId(),
      familyId: family,
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      recipientEmail: command.recipientEmail,
      tokenHash: sha256Hex(token),
      requestId: command.requestId,
      requestHash: sha256Hex(JSON.stringify({ familyId: family, email: command.recipientEmail })),
    })
    switch (result.outcome) {
      case 'refused':
        throw new FamilyInvitationRefusedError(result.reason)
      case 'not_found':
        throw new FamilyMembershipNotFoundError()
      case 'conflict':
        throw new FamilyCommandConflictError()
      case 'replayed':
        // O retry não produz outro segredo nem outro e-mail para o mesmo comando.
        return { invitationId: result.invitationId, version: result.version }
      case 'issued':
        await this.deliver(result.invitationId, token, result.delivery)
        return { invitationId: result.invitationId, version: result.version }
    }
  }

  async withdrawInvitation(
    actor: VerifiedActor,
    familyId: string,
    invitationId: string,
    input: unknown,
    recentAuthentication: boolean,
  ) {
    this.requireRecent(actor, recentAuthentication)
    const command = WithdrawFamilyAdultInvitationSchema.parse(input)
    const result = await this.repository.withdrawInvitation({
      familyId: IdentityUuidSchema.parse(familyId),
      invitationId: IdentityUuidSchema.parse(invitationId),
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      ...command,
    })
    if (result.outcome !== 'withdrawn')
      throw result.outcome === 'not_found'
        ? new FamilyMembershipNotFoundError()
        : new FamilyCommandConflictError()
    return { version: result.version }
  }

  async previewInvitation(actor: VerifiedActor, token: string) {
    this.assertAdult(actor)
    const secret = FamilyAdultInvitationTokenSchema.parse(token)
    const preview = await this.repository.previewInvitation(actor, sha256Hex(secret))
    if (!preview) throw new FamilyInvitationUnavailableError()
    return preview
  }

  async acceptInvitation(actor: VerifiedActor, input: unknown, recentAuthentication: boolean) {
    this.requireRecent(actor, recentAuthentication)
    const command = AcceptFamilyAdultInvitationSchema.parse(input)
    const result = await this.repository.acceptInvitation({
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      tokenHash: sha256Hex(command.token),
      termsVersion: command.termsVersion,
      requestId: command.requestId,
    })
    if (result.outcome === 'unavailable') throw new FamilyInvitationUnavailableError()
    return {
      familyId: result.familyId,
      guardianshipPending: true as const,
      needsNickname: result.needsNickname,
    }
  }

  leave(actor: VerifiedActor, familyId: string, input: unknown, recentAuthentication: boolean) {
    return this.exit(actor, familyId, actor.actorId, input, recentAuthentication)
  }

  removeAdult(
    actor: VerifiedActor,
    familyId: string,
    targetUserId: string,
    input: unknown,
    recentAuthentication: boolean,
  ) {
    return this.exit(
      actor,
      familyId,
      IdentityUuidSchema.parse(targetUserId),
      input,
      recentAuthentication,
    )
  }

  async reviewExit(staffUserId: string, familyId: string, exitId: string, input: unknown) {
    const command = ReviewFamilyExitSchema.parse(input)
    const result = await this.repository.reviewExit({
      ...command,
      staffUserId: IdentityUuidSchema.parse(staffUserId),
      familyId: IdentityUuidSchema.parse(familyId),
      exitId: IdentityUuidSchema.parse(exitId),
    })
    if (result.outcome !== 'reviewed')
      throw result.outcome === 'not_found'
        ? new FamilyMembershipNotFoundError()
        : new FamilyCommandConflictError()
    return { version: result.version }
  }

  async moderateNickname(staffUserId: string, userId: string, input: unknown) {
    const command = ModerateAdultNicknameSchema.parse(input)
    const result = await this.repository.moderateNickname({
      ...command,
      staffUserId: IdentityUuidSchema.parse(staffUserId),
      userId: IdentityUuidSchema.parse(userId),
    })
    if (result.outcome === 'not_found') throw new FamilyMembershipNotFoundError()
    return { moderated: true as const }
  }

  async listPublicIdentities(input: unknown) {
    const { userIds } = AdultPublicIdentitiesRequestSchema.parse(input)
    return { identities: [...(await this.repository.listPublicIdentities(userIds))] }
  }

  private async exit(
    actor: VerifiedActor,
    familyId: string,
    targetUserId: string,
    input: unknown,
    recentAuthentication: boolean,
  ) {
    this.requireRecent(actor, recentAuthentication)
    const { requestId } = FamilyExitCommandSchema.parse(input)
    const result = await this.repository.recordExit({
      id: this.options.newId(),
      familyId: IdentityUuidSchema.parse(familyId),
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      targetUserId,
      requestId,
    })
    if (result.outcome !== 'exited')
      throw result.outcome === 'principal'
        ? new FamilyPrincipalExitError()
        : new FamilyMembershipNotFoundError()
    return result.result
  }

  /** Best-effort, como o código de entrada: a falha é registrada e o convite continua válido. */
  private async deliver(
    invitationId: string,
    token: string,
    delivery: Readonly<{ recipientEmail: string; inviterLabel: string; expiresAt: Date }>,
  ) {
    const [year, month, day] = saoPauloDayKey(delivery.expiresAt).split('-')
    const link = new URL('/convite/familia', this.options.familiaUrl)
    // O segredo vai no fragmento: não chega a servidores, logs de acesso nem ao Referer.
    link.hash = token
    try {
      await this.messaging.sendEmail({
        templateKey: FAMILY_ADULT_INVITATION_TEMPLATE,
        recipient: { name: '', email: delivery.recipientEmail },
        variables: {
          quem_convida: delivery.inviterLabel,
          validade: `${day}/${month}/${year}`,
          link: link.href,
        },
        idempotencyKey: `family-adult-invitation-${invitationId}`,
      })
    } catch (error) {
      this.options.logger?.error('family_invitation.email_failed', {
        invitationId,
        message: error instanceof Error ? error.message : String(error),
      })
    }
  }

  private requireRecent(actor: VerifiedActor, recentAuthentication: boolean) {
    this.assertAdult(actor)
    if (!recentAuthentication) throw new ParentReauthenticationRequiredError()
  }

  private assertAdult(actor: VerifiedActor) {
    if (actor.kind !== 'adult' || actor.effectiveProfileId !== null || actor.supportCaseId !== null)
      throw new ForbiddenError('Use a sua sessão de adulto na área da família.')
  }
}
