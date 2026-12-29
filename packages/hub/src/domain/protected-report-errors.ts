import { DomainError } from './shared/errors'

export class ProtectedReportUnavailableError extends DomainError {
  readonly code = 'PROTECTED_REPORT_UNAVAILABLE'
  constructor() {
    super('Não foi possível enviar pelo canal protegido. Tente novamente.')
  }
}
