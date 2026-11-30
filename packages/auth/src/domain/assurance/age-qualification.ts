import {
  type AssurancePolicyDocument,
  AssurancePolicyDocumentSchema,
  type AssurancePurpose,
  type AssuranceQualification,
  AssuranceQualificationSchema,
} from '@sistemazero/core/assurance'
import {
  type AgeAssuranceDecision,
  AgeAssuranceDecisionSchema,
} from '@sistemazero/core/family-identity'

/** Facts are read by Auth; no HTTP caller may provide this snapshot as authorization. */
export type AgeQualificationFacts = Readonly<{
  purpose: AssurancePurpose
  subject: AgeAssuranceDecision['subject']
  policy: AssurancePolicyDocument | null
  assessment: AgeAssuranceDecision | null
  currentProfileDetailsVersion: number | null
  assessedProfileDetailsVersion: number | null
  currentProfileAgeBand: AgeAssuranceDecision['ageBand']
  revoked: boolean
  now: Date
}>
function subjectId(subject: AgeAssuranceDecision['subject']) {
  return subject.kind === 'profile' ? subject.profileId : subject.accountId
}

export function qualifyAge(facts: AgeQualificationFacts): AssuranceQualification {
  if (!Number.isFinite(facts.now.getTime()))
    return { status: 'temporarily_unavailable', reason: 'assessment_unavailable' }
  const policyResult = AssurancePolicyDocumentSchema.safeParse(facts.policy)
  if (
    !policyResult.success ||
    policyResult.data.state !== 'published' ||
    policyResult.data.purpose !== facts.purpose ||
    policyResult.data.subjectKind !== facts.subject.kind ||
    !policyResult.data.publication ||
    Date.parse(policyResult.data.publication.reviewedAt) > facts.now.getTime()
  )
    return { status: 'temporarily_unavailable', reason: 'policy_unavailable' }
  const policy = policyResult.data
  if (!facts.assessment) return { status: 'regularization_required', reason: 'missing' }
  const assessmentResult = AgeAssuranceDecisionSchema.safeParse(facts.assessment)
  if (!assessmentResult.success || !Number.isFinite(facts.now.getTime()))
    return { status: 'temporarily_unavailable', reason: 'assessment_unavailable' }
  const assessment = assessmentResult.data,
    now = facts.now.getTime()
  if (
    assessment.subject.kind !== facts.subject.kind ||
    subjectId(assessment.subject) !== subjectId(facts.subject) ||
    Date.parse(assessment.assessedAt) > now
  )
    return { status: 'temporarily_unavailable', reason: 'assessment_unavailable' }
  if (facts.revoked || assessment.state === 'revoked')
    return { status: 'regularization_required', reason: 'revoked' }
  const until = Math.min(
    Date.parse(assessment.expiresAt),
    Date.parse(assessment.assessedAt) + policy.rules.maxValiditySeconds * 1000,
  )
  if (until <= now || assessment.state === 'expired')
    return { status: 'regularization_required', reason: 'expired' }
  const method = policy.methods.find((method) => method.id === assessment.methodRef)
  if (
    !method ||
    assessment.policyVersion !== policy.policyVersion ||
    assessment.purpose !== facts.purpose ||
    !policy.publication ||
    Date.parse(assessment.assessedAt) < Date.parse(policy.publication.reviewedAt)
  )
    return { status: 'regularization_required', reason: 'policy_changed' }
  if (
    method.kind === 'declared_age' &&
    (assessment.state === 'confirmed' || assessment.confidence !== 'insufficient')
  )
    return { status: 'temporarily_unavailable', reason: 'assessment_unavailable' }
  if (
    facts.subject.kind === 'profile' &&
    (!Number.isInteger(facts.currentProfileDetailsVersion) ||
      !Number.isInteger(facts.assessedProfileDetailsVersion) ||
      facts.currentProfileDetailsVersion !== facts.assessedProfileDetailsVersion ||
      facts.currentProfileAgeBand === null ||
      facts.currentProfileAgeBand !== assessment.ageBand)
  )
    return { status: 'regularization_required', reason: 'subject_changed' }
  if (assessment.ageBand === null || !policy.rules.allowedAgeBands.includes(assessment.ageBand))
    return { status: 'regularization_required', reason: 'age_band_not_covered' }
  if (assessment.state === 'confirmed')
    return AssuranceQualificationSchema.parse({
      status: 'confirmed',
      assessment,
      validUntil: new Date(Math.min(now + 2000, until)).toISOString(),
    })
  if (
    assessment.state === 'inconclusive' &&
    assessment.confidence === 'insufficient' &&
    policy.rules.onInconclusive === 'restricted_education' &&
    facts.purpose === 'educational_access' &&
    facts.subject.kind === 'profile'
  )
    return AssuranceQualificationSchema.parse({
      status: 'restricted_education',
      assessment,
      validUntil: new Date(Math.min(now + 2000, until)).toISOString(),
    })
  return { status: 'regularization_required', reason: 'inconclusive' }
}
