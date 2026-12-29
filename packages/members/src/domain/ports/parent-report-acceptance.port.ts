import { DomainError } from '@sistemazero/core/errors'
import type {
  ParentReportAcceptanceReceipt,
  ParentReportAcceptanceStatus,
  ParentReportAcceptRequest,
  ParentReportIntentLocator,
} from '@sistemazero/core/parent-report-delivery/acceptance'

export type ParentReportAcceptanceFailureReason = 'denied' | 'conflict' | 'closed' | 'unavailable'
const codes = {
  denied: 'PARENT_REPORT_ACCEPTANCE_DENIED',
  conflict: 'IDEMPOTENCY_CONFLICT',
  closed: 'PARENT_REPORT_ADMISSION_CLOSED',
  unavailable: 'PARENT_REPORT_ACCEPTANCE_UNAVAILABLE',
} as const
export class ParentReportAcceptanceFailure extends DomainError {
  readonly code: (typeof codes)[ParentReportAcceptanceFailureReason]
  constructor(readonly reason: ParentReportAcceptanceFailureReason) {
    super('Não foi possível confirmar o aceite do relatório semanal.')
    this.code = codes[reason]
  }
}
/** Aceite único não significa envio. Status reconhece vencedor por locator, não pelo candidato perdedor. */
export interface ParentReportAcceptanceGateway {
  accept(request: ParentReportAcceptRequest): Promise<ParentReportAcceptanceReceipt>
  status(locator: ParentReportIntentLocator): Promise<ParentReportAcceptanceStatus>
}
