import { randomBytes } from 'node:crypto'
import { VersionSchema } from '@sistemazero/core/contracts'
import type { ProfileGuardianPermission, VerifiedActor } from '@sistemazero/core/family-identity'
import {
  type GuardianInvitationAccepted,
  type GuardianInvitationIssued,
  GuardianInvitationTokenSchema,
  guardianInvitationProfileIds,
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
const INVITATION_TTL_MS = 7 * 86_400_000

/**
 * O `requestId` do convite de cada criança do link de várias: derivado do pedido e da criança
 * (estável no retry), porque o convite por criança é único por quem convida e pedido.
 */
export function groupChildRequestId(requestId: string, profileId: string): string {
  const hash = sha256Hex(`guardian-invitation-group:${requestId}:${profileId}`)
  const variant = (8 | (Number.parseInt(hash.slice(16, 17), 16) & 3)).toString(16)
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-5${hash.slice(13, 16)}-${variant}${hash.slice(17, 20)}-${hash.slice(20, 32)}`
}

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

  async issue(
    actor: VerifiedActor,
    command: IssueCommand,
    recentAuthentication: boolean,
  ): Promise<GuardianInvitationIssued> {
    this.requireParent(actor, recentAuthentication)
    const parsed = issueSchema.parse(command)
    const permissions = [...parsed.permissions].sort()
    const profileIds = guardianInvitationProfileIds(parsed)
    if (profileIds.length > 1) return this.issueGroup(actor, parsed, profileIds, permissions)
    const [profileId] = profileIds
    if (!profileId) throw new ForbiddenError('Não foi possível emitir o convite.')
    // O hash do convite de uma criança segue o comando antigo, campo a campo e na mesma ordem.
    const single = {
      profileId,
      recipientEmail: parsed.recipientEmail,
      permissions,
      requestId: parsed.requestId,
      replaces: parsed.replaces,
    }
    const requestHash = sha256Hex(JSON.stringify(single))
    const token = randomBytes(32).toString('base64url')
    const now = this.clock()
    const result = await this.repository.issue({
      ...single,
      requestHash,
      id: this.newId(),
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      tokenHash: sha256Hex(token),
      expiresAt: new Date(now.getTime() + INVITATION_TTL_MS),
    })
    if (result.outcome === 'conflict') throw new GuardianVersionConflictError()
    if (result.outcome === 'not_found')
      throw new ForbiddenError('Não foi possível emitir o convite.')
    // O retry informa a referência, sem produzir outro segredo para o mesmo comando.
    return {
      invitationId: result.invitationId,
      version: result.version,
      delivery: result.outcome === 'issued' ? { token } : null,
      ...(parsed.profileIds
        ? {
            invitations: [
              { profileId, invitationId: result.invitationId, version: result.version },
            ],
          }
        : {}),
    }
  }

  /**
   * Um link para várias crianças (Mesa da família, lote 3): um convite por criança, com toda a
   * régua do convite avulso, amarrado a UM segredo. O segredo de cada convite por criança é
   * sorteado e descartado (nunca entregue): só o do grupo abre o aceite.
   */
  private async issueGroup(
    actor: VerifiedActor,
    parsed: z.output<typeof issueSchema>,
    profileIds: readonly string[],
    permissions: readonly ProfileGuardianPermission[],
  ): Promise<GuardianInvitationIssued> {
    const requestHash = sha256Hex(
      JSON.stringify({
        profileIds,
        recipientEmail: parsed.recipientEmail,
        permissions,
        requestId: parsed.requestId,
        replaces: null,
      }),
    )
    const token = randomBytes(32).toString('base64url')
    const now = this.clock()
    const invitations = profileIds.map((profileId) => {
      const requestId = groupChildRequestId(parsed.requestId, profileId)
      return {
        id: this.newId(),
        profileId,
        tokenHash: sha256Hex(randomBytes(32).toString('base64url')),
        requestId,
        requestHash: sha256Hex(
          JSON.stringify({
            profileId,
            recipientEmail: parsed.recipientEmail,
            permissions,
            requestId,
            replaces: null,
          }),
        ),
      }
    })
    const result = await this.repository.issueGroup({
      id: this.newId(),
      actorUserId: actor.actorId,
      actorSessionId: actor.sessionId,
      recipientEmail: parsed.recipientEmail,
      permissions,
      tokenHash: sha256Hex(token),
      requestId: parsed.requestId,
      requestHash,
      expiresAt: new Date(now.getTime() + INVITATION_TTL_MS),
      invitations,
    })
    if (result.outcome === 'conflict') throw new GuardianVersionConflictError()
    if (result.outcome === 'not_found')
      throw new ForbiddenError('Não foi possível emitir o convite.')
    const [first] = result.invitations
    if (!first) throw new ForbiddenError('Não foi possível emitir o convite.')
    return {
      invitationId: first.invitationId,
      version: first.version,
      delivery: result.outcome === 'issued' ? { token } : null,
      invitations: result.invitations.map((invitation) => ({ ...invitation })),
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
  ): Promise<GuardianInvitationAccepted> {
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
    const accepted: GuardianInvitationAccepted = {
      profileId: result.profileId,
      authorizationVersion: result.authorizationVersion,
      ...(result.profiles ? { profiles: result.profiles.map((profile) => ({ ...profile })) } : {}),
    }
    return accepted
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
