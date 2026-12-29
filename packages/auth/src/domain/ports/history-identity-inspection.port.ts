import type {
  HistoryIdentityInspection,
  HistoryIdentityInspectionRequest,
} from '@sistemazero/core/learning-identity'

export interface HistoryIdentityInspectionRepository {
  inspect(request: HistoryIdentityInspectionRequest): Promise<HistoryIdentityInspection>
}
