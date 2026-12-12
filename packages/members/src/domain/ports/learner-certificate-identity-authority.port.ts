import type {
  OwnedLearningProfileRequest,
  OwnedLearningProfileScope,
} from '@sistemazero/core/learning-identity'
import type {
  LearnerCertificateIdentityRequest,
  LearnerCertificateIdentityScope,
} from '@sistemazero/core/learning-identity/certificate'

export interface LearnerCertificateIdentityAuthority {
  read(request: LearnerCertificateIdentityRequest): Promise<LearnerCertificateIdentityScope>
  /** Same regular ownership authority, with private certificate identity explicitly requested. */
  readOwned?(request: OwnedLearningProfileRequest): Promise<OwnedLearningProfileScope>
}
