import {
  type AccessIdentityRequest,
  AccessIdentityRequestSchema,
} from '@sistemazero/core/access-rights'
import type { AccessIdentityRepository } from '../../domain/ports/access-identity-repository.port'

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
}
