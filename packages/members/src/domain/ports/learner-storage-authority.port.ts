import type {
  LearnerStorageScope,
  LearnerStorageScopeRequest,
} from '@sistemazero/core/learning-identity'

export interface LearnerStorageAuthority {
  /** Current Auth-owned study identity. Neither a license nor a billing context. */
  read(actor: LearnerStorageScopeRequest): Promise<LearnerStorageScope>
}
