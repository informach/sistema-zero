import { ForbiddenError } from '@sistemazero/core/http'
import {
  type LearnerStorageScopeRequest,
  LearnerStorageScopeRequestSchema,
} from '@sistemazero/core/learning-identity'
import type { LearnerStorageAuthority } from '../../domain/ports/learner-storage-authority.port'

/** Resolve once per request; keep the returned actor/storage/window separate from billing. */
export class ResolveLearnerExecutionService {
  constructor(private readonly authority: LearnerStorageAuthority) {}
  async resolve(input: LearnerStorageScopeRequest) {
    const actor = LearnerStorageScopeRequestSchema.parse(input),
      scope = await this.authority.read(actor)
    if (scope.state === 'denied')
      throw new ForbiddenError('Esta sessão não pode abrir a área de estudo.')
    return scope
  }
}
