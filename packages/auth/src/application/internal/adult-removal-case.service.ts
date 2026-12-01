import {
  type CancelAdultRemovalCaseRequest,
  CancelAdultRemovalCaseRequestSchema,
  type CaptureAdultRemovalCaseRequest,
  CaptureAdultRemovalCaseRequestSchema,
  type ReadAdultRemovalCaseRequest,
  ReadAdultRemovalCaseRequestSchema,
} from '@sistemazero/core/account-removal/case'
import type { AdultRemovalCaseRepository } from '../../domain/ports/adult-removal-case.port'

export class AdultRemovalCaseService {
  constructor(private readonly repository: AdultRemovalCaseRepository) {}
  capture(request: CaptureAdultRemovalCaseRequest) {
    return this.repository.capture(CaptureAdultRemovalCaseRequestSchema.parse(request))
  }
  cancel(request: CancelAdultRemovalCaseRequest) {
    return this.repository.cancel(CancelAdultRemovalCaseRequestSchema.parse(request))
  }
  read(request: ReadAdultRemovalCaseRequest) {
    return this.repository.read(ReadAdultRemovalCaseRequestSchema.parse(request))
  }
}
