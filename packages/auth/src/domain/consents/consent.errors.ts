import { DomainError } from '@sistemazero/core/errors'
export type ConsentErrorCode =
  | 'CONSENT_VERSION_CONFLICT'
  | 'CONSENT_POLICY_UNAVAILABLE'
  | 'CONSENT_WITHDRAW_REQUIRED'
  | 'CONSENT_IDEMPOTENCY_CONFLICT'
const messages: Record<ConsentErrorCode, string> = {
  CONSENT_VERSION_CONFLICT: 'Esta decisão mudou. Atualize antes de continuar.',
  CONSENT_POLICY_UNAVAILABLE: 'O texto desta autorização ainda não está disponível para aceite.',
  CONSENT_WITHDRAW_REQUIRED:
    'Retire explicitamente sua negativa anterior antes de registrar um novo aceite.',
  CONSENT_IDEMPOTENCY_CONFLICT: 'Este pedido já foi utilizado para outra decisão.',
}
export class ConsentCommandError extends DomainError {
  constructor(readonly code: ConsentErrorCode) {
    super(messages[code])
  }
}
