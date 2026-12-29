import {
  type LearnerLegacyAccessOriginV2Request,
  LearnerLegacyAccessOriginV2RequestSchema,
} from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
import type { LearnerLegacyAccessOriginV2Repository } from '../../domain/ports/learner-legacy-access-origin-v2.port'
export class ReadLearnerLegacyAccessOriginV2Service {
  constructor(private readonly repository: LearnerLegacyAccessOriginV2Repository) {}
  execute(input: LearnerLegacyAccessOriginV2Request) {
    return this.repository.read(LearnerLegacyAccessOriginV2RequestSchema.parse(input))
  }
}
