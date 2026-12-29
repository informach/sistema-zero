import 'server-only'
import type {
  AssurancePurpose,
  RecordAgeAssessmentCommand,
  RevokeAgeAssessmentCommand,
} from '@sistemazero/core/assurance'
import type { AgeAssuranceDecision } from '@sistemazero/core/family-identity'
import { gatewayFetch } from './gateway'

export function reviewAgeAssessment(
  subject: AgeAssuranceDecision['subject'],
  purpose: AssurancePurpose,
  signal?: AbortSignal,
) {
  return gatewayFetch('/auth/admin/age-assessments/review', {
    query: {
      purpose,
      subjectKind: subject.kind,
      subjectId: subject.kind === 'profile' ? subject.profileId : subject.accountId,
    },
    signal,
  })
}
export function recordAgeAssessment(command: RecordAgeAssessmentCommand, signal?: AbortSignal) {
  return gatewayFetch('/auth/admin/age-assessments', { method: 'POST', body: command, signal })
}
export function revokeAgeAssessment(command: RevokeAgeAssessmentCommand, signal?: AbortSignal) {
  const { assessmentId, ...body } = command
  return gatewayFetch(`/auth/admin/age-assessments/${encodeURIComponent(assessmentId)}/revoke`, {
    method: 'POST',
    body,
    signal,
  })
}
