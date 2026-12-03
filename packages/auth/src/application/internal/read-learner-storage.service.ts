import {
  type LearnerStorageScopeRequest,
  LearnerStorageScopeRequestSchema,
} from '@sistemazero/core/learning-identity'
import type { LearnerStorageRepository } from '../../domain/ports/learner-storage-repository.port'

export class ReadLearnerStorageService {
  constructor(private readonly repository: LearnerStorageRepository) {}
  execute(input: LearnerStorageScopeRequest) {
    return this.repository.read(LearnerStorageScopeRequestSchema.parse(input))
  }
}
