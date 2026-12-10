import { randomUUID } from 'node:crypto'
import {
  AdultLearnerDelegationCommandSchema,
  AdultLearnerPreferencesQuerySchema,
  AdultLearnerRevokeStudyGrantCommandSchema,
  AdultLearnerStudyGrantsQuerySchema,
  FamilyContinuityClaimCommandSchema,
  FamilyContinuityDirectoryQuerySchema,
  FamilyContinuityInvitationCommandSchema,
  FamilyContinuityStudyCodeCommandSchema,
  FamilyContinuityStudyCodeReceiptSchema,
  FamilyContinuityTokenCommandSchema,
  FamilyContinuityWithdrawCommandSchema,
} from '@sistemazero/core/family-continuity'
import { TooManyRequestsError } from '@sistemazero/core/http'
import { sha256Hex } from '@sistemazero/core/security'
import { requireOwnRegularSession } from '../../domain/guardian-session/own-regular-session'
import { InvalidOtpError } from '../../domain/otp/otp.errors'
import type { FamilyContinuityRepository } from '../../domain/ports/family-continuity-repository.port'
import type { StudyAccessRepository } from '../../domain/ports/study-access-repository.port'
import type { AccessTokenClaims } from '../../domain/ports/token-issuer.port'
import { createStudyCode, STUDY_CODE_TTL_MS } from '../../domain/study-access/policy'

/** A confirmação parental só seleciona o perfil; o contato e a continuidade são do titular. */
export class FamilyContinuityService {
  readOwnStudyGrants(claims: AccessTokenClaims, input: unknown) {
    return this.repository.readOwnStudyGrants(
      requireOwnRegularSession(claims),
      AdultLearnerStudyGrantsQuerySchema.parse(input),
    )
  }
  revokeOwnStudyGrant(claims: AccessTokenClaims, input: unknown) {
    return this.repository.revokeOwnStudyGrant(
      requireOwnRegularSession(claims),
      AdultLearnerRevokeStudyGrantCommandSchema.parse(input),
    )
  }
  readPreferences(claims: AccessTokenClaims, input: unknown) {
    return this.repository.readPreferences(
      requireOwnRegularSession(claims),
      AdultLearnerPreferencesQuerySchema.parse(input),
    )
  }
  constructor(
    private readonly repository: FamilyContinuityRepository,
    private readonly studyAttempts: Pick<StudyAccessRepository, 'takeAttempt'>,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  readOwn(claims: AccessTokenClaims) {
    return this.repository.readOwn(requireOwnRegularSession(claims))
  }
  preview(claims: AccessTokenClaims, command: unknown) {
    return this.repository.preview(
      requireOwnRegularSession(claims),
      FamilyContinuityTokenCommandSchema.parse(command),
    )
  }

  readDirectory(claims: AccessTokenClaims, query: unknown) {
    return this.repository.readDirectory(
      requireOwnRegularSession(claims),
      FamilyContinuityDirectoryQuerySchema.parse(query),
    )
  }

  withdraw(claims: AccessTokenClaims, input: unknown) {
    return this.repository.withdraw(
      requireOwnRegularSession(claims),
      FamilyContinuityWithdrawCommandSchema.parse(input),
    )
  }

  async createOwnStudyCode(claims: AccessTokenClaims, input: unknown) {
    const actor = requireOwnRegularSession(claims)
    const { profileId } = FamilyContinuityStudyCodeCommandSchema.parse(input)
    const now = this.clock()
    if (!(await this.studyAttempts.takeAttempt(sha256Hex(`issue:${actor.userId}`), now)))
      throw new TooManyRequestsError(600)
    const code = createStudyCode()
    const expiresAt = new Date(now.getTime() + STUDY_CODE_TTL_MS)
    const codeExpiresAt = await this.repository.createOwnStudyCode(actor, {
      id: randomUUID(),
      codeHash: sha256Hex(code),
      accountUserId: actor.userId,
      profileId,
      label: 'Meu acesso',
      durationDays: 30,
      expiresAt,
    })
    return FamilyContinuityStudyCodeReceiptSchema.parse({
      profileId,
      code: `${code.slice(0, 5)}-${code.slice(5)}`,
      issuedAt: now.toISOString(),
      codeExpiresAt: codeExpiresAt.toISOString(),
      durationDays: 30,
    })
  }

  invite(claims: AccessTokenClaims, input: unknown) {
    return this.repository.invite(
      requireOwnRegularSession(claims),
      FamilyContinuityInvitationCommandSchema.parse(input),
    )
  }

  async claim(claims: AccessTokenClaims, input: unknown) {
    const result = await this.repository.claim(
      requireOwnRegularSession(claims),
      FamilyContinuityClaimCommandSchema.parse(input),
    )
    // O incremento de tentativas já foi confirmado na transação. Não lançar dentro dela.
    if (result.kind === 'invalid_contact_code') throw new InvalidOtpError()
    return result.ownership
  }

  delegate(claims: AccessTokenClaims, input: unknown) {
    return this.repository.delegate(
      requireOwnRegularSession(claims),
      AdultLearnerDelegationCommandSchema.parse(input),
    )
  }
}
