import type {
  ExecutionDecision,
  PublicationBinding,
  PublicationExecution,
} from '@sistemazero/core/multiplayer'

export interface StudioExecutionProofPort {
  readExecution(input: {
    publicationId: string
    revision: string
    ownerHash: string
  }): Promise<PublicationExecution | null>
}

export interface StudioHostingPolicyRepository {
  resolve(
    binding: PublicationBinding,
    now: () => Date,
  ): Promise<{
    individual: ExecutionDecision
    multiplayer: ExecutionDecision
  }>
}
