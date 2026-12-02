import type {
  AssurancePolicyDocument,
  InitialProfileAgeDeclaration,
} from '@sistemazero/core/assurance'
import { AgeAssessmentConflictError } from './age-assessment.errors'

/** Caller owns the policy fence. Shared by the distinct initial/existing-profile protocols. */
export function requireDeclaredEducationPolicy(
  policy: AssurancePolicyDocument | null,
  declaration: InitialProfileAgeDeclaration,
): AssurancePolicyDocument {
  if (
    policy?.state !== 'published' ||
    policy.id !== declaration.policyId ||
    policy.purpose !== 'educational_access' ||
    policy.subjectKind !== 'profile' ||
    policy.policyVersion !== declaration.policyVersion ||
    policy.bodySha256 !== declaration.reviewedBodySha256 ||
    policy.methods.find((method) => method.id === declaration.methodRef)?.kind !== 'declared_age'
  )
    throw new AgeAssessmentConflictError()
  return policy
}
