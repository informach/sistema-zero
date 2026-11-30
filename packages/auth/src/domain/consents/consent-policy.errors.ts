import { DomainError } from '@sistemazero/core/errors'
export type ConsentPolicyErrorCode =
  | 'CONSENT_POLICY_DRAFT_CONFLICT'
  | 'CONSENT_POLICY_PUBLICATION_CONFLICT'
  | 'CONSENT_POLICY_REVIEW_REQUIRED'
  | 'CONSENT_POLICY_NOT_FOUND'
const messages: Record<ConsentPolicyErrorCode, string> = {
  CONSENT_POLICY_DRAFT_CONFLICT: 'Esta versão já existe ou o pedido pertence a outro texto.',
  CONSENT_POLICY_PUBLICATION_CONFLICT: 'A versão publicada mudou. Atualize antes de publicar.',
  CONSENT_POLICY_REVIEW_REQUIRED: 'Revise e aprove o texto desta versão antes de publicar.',
  CONSENT_POLICY_NOT_FOUND: 'Texto de autorização não encontrado.',
}
export class ConsentPolicyCommandError extends DomainError {
  constructor(readonly code: ConsentPolicyErrorCode) {
    super(messages[code])
  }
}
