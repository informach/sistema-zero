import type {
  AssurancePolicyDocument,
  AssurancePolicyFilter,
  AssurancePolicyInspection,
  AssurancePolicyPage,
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
  review(actorUserId: string, policyId: string): Promise<AssurancePolicyInspection>
  list(actorUserId: string, filter: AssurancePolicyFilter): Promise<AssurancePolicyPage>
}
