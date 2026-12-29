import { ValidationError } from '@sistemazero/core/errors'
import {
  CreateGuardianshipPolicyCommandSchema,
  GuardianshipPolicyFilterSchema,
  PublishGuardianshipPolicyCommandSchema,
  WithdrawGuardianshipPolicyCommandSchema,
} from '@sistemazero/core/guardianship'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ZodType } from 'zod'
import type { GuardianshipPolicyRepository } from '../../domain/ports/guardianship-policy-repository.port'

function parsed<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value)
  if (!result.success) throw new ValidationError('Revise o texto e as regras de responsabilidade.')
  return result.data
}
export class GuardianshipPolicyService {
  constructor(private readonly policies: GuardianshipPolicyRepository) {}
  createDraft(actor: string, value: unknown) {
    return this.policies.createDraft(
      parsed(IdentityUuidSchema, actor),
      parsed(CreateGuardianshipPolicyCommandSchema, value),
    )
  }
  publish(actor: string, value: unknown) {
    return this.policies.publish(
      parsed(IdentityUuidSchema, actor),
      parsed(PublishGuardianshipPolicyCommandSchema, value),
    )
  }
  withdraw(actor: string, value: unknown) {
    return this.policies.withdraw(
      parsed(IdentityUuidSchema, actor),
      parsed(WithdrawGuardianshipPolicyCommandSchema, value),
    )
  }
  review(actor: string, policyId: string) {
    return this.policies.review(
      parsed(IdentityUuidSchema, actor),
      parsed(IdentityUuidSchema, policyId),
    )
  }
  list(actor: string, value: unknown) {
    return this.policies.list(
      parsed(IdentityUuidSchema, actor),
      parsed(GuardianshipPolicyFilterSchema, value),
    )
  }
}
