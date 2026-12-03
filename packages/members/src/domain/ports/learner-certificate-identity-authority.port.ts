import type {
  LearnerCertificateIdentityRequest,
  LearnerCertificateIdentityScope,
} from '@sistemazero/core/learning-identity/certificate'

export interface LearnerCertificateIdentityAuthority {
  read(request: LearnerCertificateIdentityRequest): Promise<LearnerCertificateIdentityScope>
}
