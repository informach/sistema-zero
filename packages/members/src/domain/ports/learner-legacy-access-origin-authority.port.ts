import type {
  LearnerLegacyAccessOriginV2Request,
  LearnerLegacyAccessOriginV2Scope,
} from '@sistemazero/core/learning-identity/legacy-access-origin-v2'

export interface LearnerLegacyAccessOriginAuthority {
  read(request: LearnerLegacyAccessOriginV2Request): Promise<LearnerLegacyAccessOriginV2Scope>
}
