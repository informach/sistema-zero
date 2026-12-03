import type {
  LearnerStorageScope,
  LearnerStorageScopeRequest,
} from '@sistemazero/core/learning-identity'

export interface LearnerStorageRepository {
  read(request: LearnerStorageScopeRequest): Promise<LearnerStorageScope>
}
