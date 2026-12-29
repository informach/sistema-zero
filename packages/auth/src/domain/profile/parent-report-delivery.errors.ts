import { DomainError } from '@sistemazero/core/errors'

export class ParentReportDeliveryUnavailableError extends DomainError {
  readonly code = 'PARENT_REPORT_DELIVERY_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o destinatário do relatório agora.')
  }
}
