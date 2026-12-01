import type {
  FamilyLearnerMaterializationCommand,
  FamilyLearnerMaterializationReceipt,
} from '@sistemazero/core/profile-admission'

export type LearnerMaterializationResult =
  | Readonly<{ state: 'materialized'; receipt: FamilyLearnerMaterializationReceipt }>
  | Readonly<{ state: 'not_ready' | 'conflict' | 'unavailable' }>

export interface LearnerMaterializationGateway {
  materialize(command: FamilyLearnerMaterializationCommand): Promise<LearnerMaterializationResult>
}
