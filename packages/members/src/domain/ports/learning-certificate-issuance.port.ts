import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { CertificateBlock } from '../course/lesson-block'
import type { LearningCertificate } from './learning-certificate-repository.port'

export interface LearningCertificateTarget {
  courseId: string
  courseVersion: number
  lessonId: string
  blockId: string
}
export interface QualifiedCertificateIssue extends LearningCertificateTarget {
  id: string
  serial: string
  studentName: string
}
export interface LearningCertificateIssuance {
  inspect(
    context: LearningStorageContext,
    target: LearningCertificateTarget,
  ): Promise<{ eligible: boolean; config: CertificateBlock }>
  issue(
    context: LearningStorageContext,
    command: QualifiedCertificateIssue,
  ): Promise<{
    certificate: LearningCertificate
    config: CertificateBlock
  }>
}
