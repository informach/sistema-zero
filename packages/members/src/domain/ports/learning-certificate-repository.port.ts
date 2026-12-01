import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CertificateRecord } from '../certificate/certificate'

export type LearningCertificate = Omit<CertificateRecord, 'userId' | 'accountId'>

/** The application qualifies the student's confirmed identity and course eligibility. */
export interface IssueLearningCertificate {
  id: string
  serial: string
  courseId: string
  studentName: string
  completedAt: Date
}

export interface LearningCertificateRepository {
  find(context: LearningStorageContext, courseId: string): Promise<LearningCertificate | null>
  issue(
    context: LearningStorageContext,
    input: IssueLearningCertificate,
  ): Promise<LearningCertificate>
}
