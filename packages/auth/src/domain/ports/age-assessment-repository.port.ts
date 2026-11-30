import type {
  AssurancePurpose,
  AssuranceQualification,
  RecordAgeAssessmentCommand,
  RevokeAgeAssessmentCommand,
} from '@sistemazero/core/assurance'
import type { AgeAssuranceDecision } from '@sistemazero/core/family-identity'

/** Manual review by actual authorized staff; not a declaration endpoint or guardian proof. */
export interface AgeAssessmentRepository {
  recordReviewed(
    actorUserId: string,
    command: RecordAgeAssessmentCommand,
  ): Promise<AgeAssuranceDecision>
  revoke(actorUserId: string, command: RevokeAgeAssessmentCommand): Promise<AgeAssuranceDecision>
  qualify(
    subject: AgeAssuranceDecision['subject'],
    purpose: AssurancePurpose,
  ): Promise<AssuranceQualification>
}
