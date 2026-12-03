import type {
  LearnerMaterializationV2Command,
  LearnerMaterializationV2Receipt,
} from '@sistemazero/core/profile-admission/materialization-v2'

export type LearnerMaterializationResult =
  | Readonly<{ state: 'materialized'; receipt: LearnerMaterializationV2Receipt }>
  | Readonly<{ state: 'not_ready' | 'conflict' | 'unavailable' }>

export interface LearnerMaterializationGateway {
  materialize(command: LearnerMaterializationV2Command): Promise<LearnerMaterializationResult>
}
