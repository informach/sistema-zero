import {
  type AssurancePolicyDocument,
  AssurancePolicyDocumentSchema,
  type RecordAgeAssessmentCommand,
  RecordAgeAssessmentCommandSchema,
} from '@sistemazero/core/assurance'
import { ValidationError } from '@sistemazero/core/errors'
import {
  type AgeAssuranceDecision,
  AgeAssuranceDecisionSchema,
} from '@sistemazero/core/family-identity'

/** The repository verifies actual staff/parent authority and persists evidence atomically before returning this fact. */
export function buildAgeAssessment(input: {
  command: RecordAgeAssessmentCommand
  policy: AssurancePolicyDocument
  assessmentId: string
  evidenceId: string
  now: Date
}): AgeAssuranceDecision {
  const command = RecordAgeAssessmentCommandSchema.parse(input.command),
    policy = AssurancePolicyDocumentSchema.parse(input.policy),
    method = policy.methods.find((method) => method.id === command.methodRef),
    at = input.now.getTime(),
    until = Date.parse(command.expiresAt)
  if (
    policy.state !== 'published' ||
    policy.id !== command.policyId ||
    policy.subjectKind !== command.subject.kind ||
    !method ||
    !policy.publication ||
    Date.parse(policy.publication.reviewedAt) > at
  )
    throw new ValidationError('A política ou o método não corresponde à avaliação.')
  if (!Number.isFinite(at) || until <= at || until > at + policy.rules.maxValiditySeconds * 1000)
    throw new ValidationError('A validade ultrapassa a política de aferição.')
  if (method.kind === 'declared_age' && command.outcome !== 'declared')
    throw new ValidationError('Uma declaração não comprova verificação suficiente.')
  if (method.kind === 'manual_age_review' && command.outcome === 'declared')
    throw new ValidationError('Use o registro de revisão humana para este método.')
  const confirmed = method.kind === 'manual_age_review' && command.outcome === 'verified'
  return AgeAssuranceDecisionSchema.parse({
    id: input.assessmentId,
    subject: command.subject,
    purpose: policy.purpose,
    methodRef: method.id,
    evidenceRef: input.evidenceId,
    policyVersion: policy.policyVersion,
    state: confirmed ? 'confirmed' : 'inconclusive',
    confidence: confirmed ? 'sufficient' : 'insufficient',
    ageBand: command.ageBand,
    assessedAt: input.now.toISOString(),
    expiresAt: command.expiresAt,
    // Age alone cannot establish parental responsibility.
    guardianAuthorityDecisionRef: null,
  })
}
