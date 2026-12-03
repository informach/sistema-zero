import { InstantSchema } from '@sistemazero/core/contracts'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import { z } from 'zod'
import type { CertificateRecord } from '../certificate/certificate'

export type LearningCertificate = Omit<CertificateRecord, 'userId' | 'accountId'>
export const LearningCertificateCursorSchema = z.strictObject({
  issuedAt: InstantSchema.regex(/^(?!0000-)\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/),
  id: IdentityUuidSchema,
})

/** A aplicação qualifica a identidade confirmada e a elegibilidade antes de uma nova emissão. */
export interface IssueLearningCertificate {
  id: string
  serial: string
  courseId: string
  studentName: string
  completedAt: Date
}

export interface LearningCertificateRepository {
  byId(context: LearningStorageContext, certificateId: string): Promise<LearningCertificate | null>
  list(
    context: LearningStorageContext,
    input?: {
      after?: { issuedAt: string; id: string }
    },
  ): Promise<{
    certificates: LearningCertificate[]
    nextCursor: { issuedAt: string; id: string } | null
    legacyState: 'known' | 'classification_pending'
  }>
  find(context: LearningStorageContext, courseId: string): Promise<LearningCertificate | null>
  issue(
    context: LearningStorageContext,
    input: IssueLearningCertificate,
  ): Promise<LearningCertificate>
}
