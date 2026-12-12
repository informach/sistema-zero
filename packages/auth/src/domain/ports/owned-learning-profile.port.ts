import type {
  OwnedLearningProfileRequest,
  OwnedLearningProfileScope,
} from '@sistemazero/core/learning-identity'

export interface OwnedLearningProfileReader {
  read(input: OwnedLearningProfileRequest): Promise<OwnedLearningProfileScope>
}
