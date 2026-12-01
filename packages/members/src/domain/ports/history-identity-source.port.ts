import type {
  HistoryIdentityInspection,
  HistoryIdentityInspectionRequest,
} from '@sistemazero/core/learning-identity'

export interface HistoryIdentitySource {
  inspect(request: HistoryIdentityInspectionRequest): Promise<HistoryIdentityInspection>
}
