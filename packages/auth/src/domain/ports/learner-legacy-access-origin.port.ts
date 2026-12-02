import type {
  LearnerLegacyAccessOriginRequest,
  LearnerLegacyAccessOriginScope,
} from '@sistemazero/core/learning-identity/legacy-access-origin'
export interface LearnerLegacyAccessOriginRepository {
  read(request: LearnerLegacyAccessOriginRequest): Promise<LearnerLegacyAccessOriginScope>
}
