import {
  type AccessIdentityRequest,
  AccessIdentityRequestSchema,
} from '@sistemazero/core/access-rights'
import {
  ProfileCommercialOriginRequestSchema,
  ProfileCommercialOriginSchema,
} from '@sistemazero/core/profile-admission'
import type { AccessIdentityRepository } from '../../domain/ports/access-identity-repository.port'
import { StudyAuthorityUnavailableError } from '../../domain/study-access/errors'

export class ReadAccessIdentityService {
  constructor(
    private readonly repository: AccessIdentityRepository,
    private readonly clock: () => Date,
  ) {}

  execute(input: AccessIdentityRequest) {
    const request = AccessIdentityRequestSchema.parse(input)
    const now = this.clock()
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de identidade inválido.')
    return this.repository.scope(request, now)
  }
  async commercialProfile(input: unknown) {
    const request = ProfileCommercialOriginRequestSchema.parse(input)
    if (!this.repository.commercialProfile) throw new StudyAuthorityUnavailableError()
    const start = this.clock().getTime()
    if (!Number.isFinite(start)) throw new StudyAuthorityUnavailableError()
    const proof = ProfileCommercialOriginSchema.parse(
      await this.repository.commercialProfile(request.profileId, new Date(start)),
    )
    const end = this.clock().getTime()
    if (
      ![start, end].every(Number.isFinite) ||
      end < start ||
      end >= Date.parse(proof.validUntil) ||
      proof.profileId !== request.profileId ||
      proof.checkedAt !== new Date(start).toISOString()
    )
      throw new StudyAuthorityUnavailableError()
    return proof
  }
}
