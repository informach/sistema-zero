import { DomainError } from '../shared/errors'
export class ParentReportQualifiedRequiredError extends DomainError {
  readonly code = 'PARENT_REPORT_QUALIFIED_REQUIRED'
  constructor() {
    super('O relatório semanal exige aceitação qualificada.')
  }
}
export class ParentReportAdmissionClosedError extends DomainError {
  readonly code = 'PARENT_REPORT_ADMISSION_CLOSED'
  constructor() {
    super('A admissão desta semana foi encerrada ou ainda não está aberta.')
  }
}
export class ParentReportAcceptanceUnavailableError extends DomainError {
  readonly code = 'PARENT_REPORT_ACCEPTANCE_UNAVAILABLE'
  constructor() {
    super(
      'Não foi possível conferir o aceite do relatório. Consulte a intenção antes de tentar novamente.',
    )
  }
}
export class ParentReportAcceptanceDeniedError extends DomainError {
  readonly code = 'PARENT_REPORT_ACCEPTANCE_DENIED'
  constructor() {
    super('A destinação atual não autoriza este relatório.')
  }
}
