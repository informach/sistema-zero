import type {
  StaffLearningPreviewAuthorization,
  StaffLearningPreviewRequest,
} from '@sistemazero/core/staff'

/** Fonte Auth própria de prévia: papel atual não é licença nem identidade infantil. */
export interface StaffLearningPreviewAuthority {
  read(request: StaffLearningPreviewRequest): Promise<StaffLearningPreviewAuthorization>
}
