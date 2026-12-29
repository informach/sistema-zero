import {
  type LearnerCertificateIdentityRequest,
  LearnerCertificateIdentityRequestSchema,
} from '@sistemazero/core/learning-identity/certificate'
import type { LearnerCertificateIdentityRepository } from '../../domain/ports/learner-certificate-identity.port'
export class ReadLearnerCertificateIdentityService {
  constructor(private readonly repository: LearnerCertificateIdentityRepository) {}
  execute(input: LearnerCertificateIdentityRequest) {
    return this.repository.read(LearnerCertificateIdentityRequestSchema.parse(input))
  }
}
