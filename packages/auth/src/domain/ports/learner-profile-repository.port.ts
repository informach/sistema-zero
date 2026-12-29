import type {
  EditLearnerProfileDetailsCommand,
  LearnerProfileActor,
  LearnerProfileDetails,
  LearnerProfileDetailsReceipt,
} from '@sistemazero/core/family-identity'

export interface LearnerProfileRepository {
  read(actor: LearnerProfileActor): Promise<LearnerProfileDetails>
  edit(
    actor: LearnerProfileActor,
    command: EditLearnerProfileDetailsCommand,
    requestHash: string,
  ): Promise<LearnerProfileDetailsReceipt>
}
