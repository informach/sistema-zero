import {
  type ParentReportAuthorizationRequest,
  ParentReportAuthorizationRequestSchema,
  type ParentReportCandidatesQuery,
  ParentReportCandidatesQuerySchema,
} from '@sistemazero/core/parent-report-delivery'
import type { ParentReportDeliveryRepository } from '../../domain/ports/parent-report-delivery.port'

export class ParentReportDeliveryService {
  constructor(private readonly repository: ParentReportDeliveryRepository) {}
  candidates(query: ParentReportCandidatesQuery) {
    return this.repository.candidates(ParentReportCandidatesQuerySchema.parse(query))
  }
  authorize(request: ParentReportAuthorizationRequest) {
    return this.repository.authorize(ParentReportAuthorizationRequestSchema.parse(request))
  }
}
