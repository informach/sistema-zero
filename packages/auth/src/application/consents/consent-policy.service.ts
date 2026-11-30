import {
  type CreateConsentPolicyCommand,
  CreateConsentPolicyCommandSchema,
  type PublishConsentPolicyCommand,
  PublishConsentPolicyCommandSchema,
  type WithdrawConsentPolicyCommand,
  WithdrawConsentPolicyCommandSchema,
} from '@sistemazero/core/consents'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type {
  ConsentPolicyFilter,
  ConsentPolicyRepository,
} from '../../domain/ports/consent-policy-repository.port'

export class ConsentPolicyService {
  constructor(private readonly repository: ConsentPolicyRepository) {}
  createDraft(actorId: string, input: CreateConsentPolicyCommand) {
    return this.repository.createDraft(
      IdentityUuidSchema.parse(actorId),
      CreateConsentPolicyCommandSchema.parse(input),
    )
  }
  publish(actorId: string, input: PublishConsentPolicyCommand) {
    return this.repository.publish(
      IdentityUuidSchema.parse(actorId),
      PublishConsentPolicyCommandSchema.parse(input),
    )
  }
  withdraw(actorId: string, input: WithdrawConsentPolicyCommand) {
    return this.repository.withdraw(
      IdentityUuidSchema.parse(actorId),
      WithdrawConsentPolicyCommandSchema.parse(input),
    )
  }
  inspect(actorId: string, policyId: string) {
    return this.repository.inspect(
      IdentityUuidSchema.parse(actorId),
      IdentityUuidSchema.parse(policyId),
    )
  }
  list(actorId: string, filter: ConsentPolicyFilter) {
    return this.repository.list(IdentityUuidSchema.parse(actorId), filter)
  }
}
