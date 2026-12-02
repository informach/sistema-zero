import {
  type LearnerLegacyAccessOriginRequest,
  LearnerLegacyAccessOriginRequestSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin'
import type { LearnerLegacyAccessOriginRepository } from '../../domain/ports/learner-legacy-access-origin.port'
export class ReadLearnerLegacyAccessOriginService {
  constructor(private readonly repository: LearnerLegacyAccessOriginRepository) {}
  execute(input: LearnerLegacyAccessOriginRequest) {
    return this.repository.read(LearnerLegacyAccessOriginRequestSchema.parse(input))
  }
}
