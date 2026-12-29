import {
  type GuardianAuthorizationRequest,
  GuardianAuthorizationRequestSchema,
} from '@sistemazero/core/family-identity'
import type { GuardianAuthorizationRepository } from '../../domain/ports/guardian-authorization-repository.port'

export class ReadGuardianAuthorizationService {
  constructor(
    private readonly repository: GuardianAuthorizationRepository,
    private readonly clock: () => Date,
  ) {}
  execute(input: GuardianAuthorizationRequest) {
    const request = GuardianAuthorizationRequestSchema.parse(input)
    const now = this.clock()
    if (!Number.isFinite(now.getTime())) throw new Error('Relógio de autorização inválido.')
    return this.repository.authorize(request, now)
  }
}
