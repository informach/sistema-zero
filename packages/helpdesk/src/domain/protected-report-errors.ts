import { DomainError } from '@sistemazero/core/errors'

export class ProtectedHubReportUnavailableError extends DomainError {
  readonly code = 'PROTECTED_HUB_REPORT_UNAVAILABLE'
  constructor() {
    super('Não foi possível confirmar o envio protegido. Tente novamente com o mesmo pedido.')
  }
}
