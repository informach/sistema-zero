import {
  AdultLearnerDelegationCommandSchema,
  FamilyContinuityClaimCommandSchema,
  FamilyContinuityInvitationCommandSchema,
} from '@sistemazero/core/family-continuity'
import { UnauthorizedError } from '@sistemazero/core/http'
import { guardianSessionFromClaims } from '../../domain/guardian-session/guardian-session-carrier'
import { InvalidOtpError } from '../../domain/otp/otp.errors'
import type { FamilyContinuityRepository } from '../../domain/ports/family-continuity-repository.port'
import type { AccessTokenClaims } from '../../domain/ports/token-issuer.port'

/** A confirmação parental só seleciona o perfil; o contato e a continuidade são do titular. */
export class FamilyContinuityService {
  constructor(private readonly repository: FamilyContinuityRepository) {}

  invite(claims: AccessTokenClaims, input: unknown) {
    return this.repository.invite(
      this.actor(claims),
      FamilyContinuityInvitationCommandSchema.parse(input),
    )
  }

  async claim(claims: AccessTokenClaims, input: unknown) {
    const result = await this.repository.claim(
      this.actor(claims),
      FamilyContinuityClaimCommandSchema.parse(input),
    )
    // O incremento de tentativas já foi confirmado na transação. Não lançar dentro dela.
    if (result.kind === 'invalid_contact_code') throw new InvalidOtpError()
    return result.ownership
  }

  delegate(claims: AccessTokenClaims, input: unknown) {
    return this.repository.delegate(
      this.actor(claims),
      AdultLearnerDelegationCommandSchema.parse(input),
    )
  }

  private actor(claims: AccessTokenClaims) {
    const carrier = guardianSessionFromClaims(claims)
    if (carrier?.carrier !== 'regular')
      throw new UnauthorizedError('Entre na sua própria conta para continuar.')
    return { userId: claims.sub, sessionId: carrier.sessionId }
  }
}
