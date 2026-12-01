import type {
  AdultRemovalCaseReceipt,
  CancelAdultRemovalCaseRequest,
  CaptureAdultRemovalCaseRequest,
  ReadAdultRemovalCaseRequest,
} from '@sistemazero/core/account-removal/case'

/** Diagnostic lifecycle only. A draft never approves execution of adult removal. */
export interface AdultRemovalCaseRepository {
  capture(request: CaptureAdultRemovalCaseRequest): Promise<AdultRemovalCaseReceipt>
  cancel(request: CancelAdultRemovalCaseRequest): Promise<AdultRemovalCaseReceipt>
  read(request: ReadAdultRemovalCaseRequest): Promise<AdultRemovalCaseReceipt>
}
