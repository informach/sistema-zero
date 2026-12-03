import type {
  LearnerLegacyAccessOriginV2Request,
  LearnerLegacyAccessOriginV2Scope,
} from '@sistemazero/core/learning-identity/legacy-access-origin-v2'
export interface LearnerLegacyAccessOriginV2Repository {
  read(request: LearnerLegacyAccessOriginV2Request): Promise<LearnerLegacyAccessOriginV2Scope>
}
