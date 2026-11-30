import type {
  AgeAssessmentReview,
  AssurancePurpose,
  AssuranceQualification,
  RecordAgeAssessmentCommand,
  RevokeAgeAssessmentCommand,
} from '@sistemazero/core/assurance'
import type { AgeAssuranceDecision } from '@sistemazero/core/family-identity'

/** Manual review by actual authorized staff; not a declaration endpoint or guardian proof. */
export interface AgeAssessmentRepository {
  reviewSubject(
    actorUserId: string,
    subject: AgeAssuranceDecision['subject'],
    purpose: AssurancePurpose,
  ): Promise<AgeAssessmentReview>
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
