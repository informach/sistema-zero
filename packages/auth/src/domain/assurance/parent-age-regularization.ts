import type {
  AssuranceMethodKind,
  AssurancePolicyDocument,
  AssuranceQualification,
} from '@sistemazero/core/assurance'
import {
  type ParentAgeRegularizationState,
  ParentAgeRegularizationStateSchema,
} from '@sistemazero/core/assurance/parent-age-declaration'

/** Current Auth-owned facts only. Never supersede a human assessment with a weaker declaration. */
export function parentAgeRegularizationState(facts: {
  birthDate: string | null
  policy: AssurancePolicyDocument | null
  qualification: AssuranceQualification
  latest: { assessmentId: string; method: AssuranceMethodKind; revoked: boolean } | null
}): ParentAgeRegularizationState {
  if (facts.birthDate === null) return { state: 'birth_date_required' }
  const qualification = facts.qualification
  if (qualification.status === 'temporarily_unavailable')
    return { state: 'temporarily_unavailable', reason: qualification.reason }
  const policy = facts.policy
  if (
    policy?.state !== 'published' ||
    policy.purpose !== 'educational_access' ||
    policy.subjectKind !== 'profile' ||
    !policy.publication
  )
    return { state: 'temporarily_unavailable', reason: 'policy_unavailable' }
  if (qualification.status === 'confirmed' || qualification.status === 'restricted_education') {
    if (
      !facts.latest ||
      facts.latest.revoked ||
      facts.latest.assessmentId !== qualification.assessment.id ||
      (qualification.status === 'confirmed' && facts.latest.method !== 'manual_age_review')
    )
      return { state: 'temporarily_unavailable', reason: 'assessment_unavailable' }
    return {
      state: 'not_required',
      basis: qualification.status === 'confirmed' ? 'human_verification' : 'restricted_education',
    }
  }
  if (facts.latest?.revoked || qualification.reason === 'revoked')
    return { state: 'manual_review_required', reason: 'revoked_evidence' }
  if (facts.latest?.method === 'manual_age_review')
    return { state: 'manual_review_required', reason: 'prior_human_review' }
  if (qualification.reason === 'inconclusive' || qualification.reason === 'age_band_not_covered')
    return { state: 'manual_review_required', reason: qualification.reason }
  // Missing must agree with the actual ledger; never repair ambiguous facts by inserting a new one.
  if ((qualification.reason === 'missing') !== (facts.latest === null))
    return { state: 'temporarily_unavailable', reason: 'assessment_unavailable' }
  const method = policy.methods.find((item) => item.kind === 'declared_age')
  if (!method) return { state: 'manual_review_required', reason: 'declaration_not_supported' }
  return ParentAgeRegularizationStateSchema.parse({
    state: 'declaration_available',
    terms: {
      policyId: policy.id,
      policyVersion: policy.policyVersion,
      methodRef: method.id,
      bodySha256: policy.bodySha256,
      rationale: policy.rules.rationale,
    },
  })
}
