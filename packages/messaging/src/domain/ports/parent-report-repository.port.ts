import type {
  ParentReportAcceptanceReceipt,
  ParentReportAcceptRequest,
  ParentReportIntentLocator,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import type { Message } from '../message/message.aggregate'
export interface ParentReportQualification {
  request: ParentReportAcceptRequest
  fingerprint: string
  scopeFingerprint: string
  authorizationSnapshotHash: string
  authorityValidUntil: string
  /** Cerca interna, nunca serializada ou fornecida pela borda HTTP. */
  window: { deadline: number; assertCurrent(): number }
}
export interface ParentReportAcceptanceRepository {
  findQualifiedWeekly(
    intent: ParentReportIntentLocator,
  ): Promise<ParentReportAcceptanceReceipt | null>
  createQualifiedWeekly(
    message: Message,
    qualification: ParentReportQualification,
  ): Promise<ParentReportAcceptanceReceipt>
}
