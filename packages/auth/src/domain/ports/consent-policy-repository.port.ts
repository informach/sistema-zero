import type {
  ConsentContext,
  ConsentPolicyDocument,
  ConsentPolicyInspection,
  ConsentPolicyPage,
  ConsentPolicyPublicationReceipt,
  ConsentPolicyWithdrawalReceipt,
  ConsentPurpose,
  CreateConsentPolicyCommand,
  PublishConsentPolicyCommand,
  WithdrawConsentPolicyCommand,
} from '@sistemazero/core/consents'
import type { FamilyPageRequest } from '@sistemazero/core/family-identity'
export type ConsentPolicyFilter = Readonly<
  FamilyPageRequest & { purpose?: ConsentPurpose; contextKind?: ConsentContext['kind'] }
>
export interface ConsentPolicyRepository {
  withdraw(
    actorUserId: string,
    command: WithdrawConsentPolicyCommand,
  ): Promise<ConsentPolicyWithdrawalReceipt>
  createDraft(
    actorUserId: string,
    command: CreateConsentPolicyCommand,
  ): Promise<ConsentPolicyDocument>
  publish(
    actorUserId: string,
    command: PublishConsentPolicyCommand,
  ): Promise<ConsentPolicyPublicationReceipt>
  inspect(actorUserId: string, policyId: string): Promise<ConsentPolicyInspection>
  list(actorUserId: string, filter: ConsentPolicyFilter): Promise<ConsentPolicyPage>
}
