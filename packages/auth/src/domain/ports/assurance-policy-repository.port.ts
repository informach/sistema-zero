import type {
  AssurancePolicyDocument,
  AssurancePolicyPublicationReceipt,
  CreateAssurancePolicyCommand,
  PublishAssurancePolicyCommand,
  WithdrawAssurancePolicyCommand,
} from '@sistemazero/core/assurance'

export interface AssurancePolicyRepository {
  createDraft(
    actorUserId: string,
    command: CreateAssurancePolicyCommand,
  ): Promise<AssurancePolicyDocument>
  publish(
    actorUserId: string,
    command: PublishAssurancePolicyCommand,
  ): Promise<AssurancePolicyPublicationReceipt>
  withdraw(
    actorUserId: string,
    command: WithdrawAssurancePolicyCommand,
  ): Promise<AssurancePolicyDocument>
  inspect(actorUserId: string, policyId: string): Promise<AssurancePolicyDocument>
}
