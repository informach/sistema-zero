import { DomainError } from '../shared/errors'

/** A fila comum não possui as exclusões por caso exigidas pelo canal protegido. */
export class LegacyReportHistoryHeldError extends DomainError {
  readonly code = 'HUB_LEGACY_REPORT_HISTORY_HELD'
  constructor() {
    super('O histórico de denúncias está reservado ao canal protegido de segurança.')
  }
}
