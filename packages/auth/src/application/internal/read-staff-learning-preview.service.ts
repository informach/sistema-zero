import {
  type StaffLearningPreviewRequest,
  StaffLearningPreviewRequestSchema,
} from '@sistemazero/core/staff'
import type { StaffLearningPreviewAuthorityRepository } from '../../domain/ports/staff-learning-preview.port'

export class ReadStaffLearningPreviewService {
  constructor(private readonly repository: StaffLearningPreviewAuthorityRepository) {}
  execute(input: StaffLearningPreviewRequest) {
    return this.repository.read(StaffLearningPreviewRequestSchema.parse(input))
  }
}
