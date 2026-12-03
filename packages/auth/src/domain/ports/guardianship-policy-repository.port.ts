import type {
  CreateGuardianshipPolicyCommand,
  GuardianshipPolicyDocument,
  GuardianshipPolicyFilter,
  GuardianshipPolicyInspection,
  GuardianshipPolicyPublication,
  GuardianshipPolicyView,
  PublishGuardianshipPolicyCommand,
  WithdrawGuardianshipPolicyCommand,
} from '@sistemazero/core/guardianship'

export interface GuardianshipPolicyRepository {
  createDraft(
    actorUserId: string,
    command: CreateGuardianshipPolicyCommand,
  ): Promise<GuardianshipPolicyDocument>
  publish(
    actorUserId: string,
    command: PublishGuardianshipPolicyCommand,
  ): Promise<GuardianshipPolicyPublication>
  withdraw(
    actorUserId: string,
    command: WithdrawGuardianshipPolicyCommand,
  ): Promise<GuardianshipPolicyDocument>
  review(actorUserId: string, policyId: string): Promise<GuardianshipPolicyInspection>
  list(
    actorUserId: string,
    filter: GuardianshipPolicyFilter,
  ): Promise<{ policies: readonly GuardianshipPolicyDocument[]; nextCursor: string | null }>
  current(): Promise<GuardianshipPolicyView | null>
}
