import {
  type HistoryIdentityInspectionRequest,
  HistoryIdentityInspectionRequestSchema,
} from '@sistemazero/core/learning-identity'
import type { HistoryIdentityInspectionRepository } from '../../domain/ports/history-identity-inspection.port'

export class InspectHistoryIdentitiesService {
  constructor(private readonly repository: HistoryIdentityInspectionRepository) {}
  execute(input: HistoryIdentityInspectionRequest) {
    return this.repository.inspect(HistoryIdentityInspectionRequestSchema.parse(input))
  }
}
