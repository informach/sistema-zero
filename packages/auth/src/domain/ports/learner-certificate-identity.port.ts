import type {
  LearnerCertificateIdentityRequest,
  LearnerCertificateIdentityScope,
} from '@sistemazero/core/learning-identity/certificate'
export interface LearnerCertificateIdentityRepository {
  read(request: LearnerCertificateIdentityRequest): Promise<LearnerCertificateIdentityScope>
}
