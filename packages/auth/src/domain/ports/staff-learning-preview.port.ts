import type {
  StaffLearningPreviewAuthorization,
  StaffLearningPreviewRequest,
} from '@sistemazero/core/staff'
export interface StaffLearningPreviewAuthorityRepository {
  read(request: StaffLearningPreviewRequest): Promise<StaffLearningPreviewAuthorization>
}
