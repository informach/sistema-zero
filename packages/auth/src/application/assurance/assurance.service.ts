import {
  AgeQualificationSelectionSchema,
  AssurancePolicyFilterSchema,
  CreateAssurancePolicyCommandSchema,
  PublishAssurancePolicyCommandSchema,
  RecordAgeAssessmentCommandSchema,
  RevokeAgeAssessmentCommandSchema,
  WithdrawAssurancePolicyCommandSchema,
} from '@sistemazero/core/assurance'
import { ValidationError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ZodType } from 'zod'
import type { AgeAssessmentRepository } from '../../domain/ports/age-assessment-repository.port'
import type { AssurancePolicyRepository } from '../../domain/ports/assurance-policy-repository.port'

function parsed<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (!result.success) throw new ValidationError('Verifique os campos da política ou avaliação.')
  return result.data
}

export class AssuranceService {
  constructor(
    private readonly policies: AssurancePolicyRepository,
    private readonly assessments: AgeAssessmentRepository,
  ) {}
  createDraft(actor: string, input: unknown) {
    return this.policies.createDraft(
      parsed(IdentityUuidSchema, actor),
      parsed(CreateAssurancePolicyCommandSchema, input),
    )
  }
  publish(actor: string, input: unknown) {
    return this.policies.publish(
      parsed(IdentityUuidSchema, actor),
      parsed(PublishAssurancePolicyCommandSchema, input),
    )
  }
  withdraw(actor: string, input: unknown) {
    return this.policies.withdraw(
      parsed(IdentityUuidSchema, actor),
      parsed(WithdrawAssurancePolicyCommandSchema, input),
    )
  }
  reviewPolicy(actor: string, policyId: string) {
    return this.policies.review(
      parsed(IdentityUuidSchema, actor),
      parsed(IdentityUuidSchema, policyId),
    )
  }
  listPolicies(actor: string, filter: unknown) {
    return this.policies.list(
      parsed(IdentityUuidSchema, actor),
      parsed(AssurancePolicyFilterSchema, filter),
    )
  }
  recordReviewed(actor: string, input: unknown) {
    return this.assessments.recordReviewed(
      parsed(IdentityUuidSchema, actor),
      parsed(RecordAgeAssessmentCommandSchema, input),
    )
  }
  reviewSubject(actor: string, input: unknown) {
    const selection = parsed(AgeQualificationSelectionSchema, input)
    return this.assessments.reviewSubject(
      parsed(IdentityUuidSchema, actor),
      selection.subject,
      selection.purpose,
    )
  }
  revoke(actor: string, input: unknown) {
    return this.assessments.revoke(
      parsed(IdentityUuidSchema, actor),
      parsed(RevokeAgeAssessmentCommandSchema, input),
    )
  }
  qualify(input: unknown) {
    const selection = parsed(AgeQualificationSelectionSchema, input)
    return this.assessments.qualify(selection.subject, selection.purpose)
  }
}
