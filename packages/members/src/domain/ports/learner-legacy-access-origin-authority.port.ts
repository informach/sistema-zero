import type {
  LearnerLegacyAccessOriginRequest,
  LearnerLegacyAccessOriginScope,
} from '@sistemazero/core/learning-identity/legacy-access-origin'

export interface LearnerLegacyAccessOriginAuthority {
  read(request: LearnerLegacyAccessOriginRequest): Promise<LearnerLegacyAccessOriginScope>
}
