import { DomainError } from '@sistemazero/core/errors'

/** Convidados gratuitos do Multiplayer (5.4): as recusas com código próprio. */
export class SponsoredGuestLimitError extends DomainError {
  readonly code = 'SPONSORED_GUEST_LIMIT_REACHED'
  constructor() {
    super('Você já tem três convidados. Apague um para criar outro.')
  }
}

/** Convidado que não existe, já foi apagado ou é de outra conta: sempre a mesma resposta. */
export class SponsoredGuestNotFoundError extends DomainError {
  readonly code = 'SPONSORED_GUEST_NOT_FOUND'
  constructor() {
    super('Convidado não encontrado.')
  }
}

/** A troca do código: a mesma recusa para desconhecido, vencido, usado ou cancelado. */
export class GuestCodeInvalidError extends DomainError {
  readonly code = 'GUEST_CODE_INVALID'
  constructor() {
    super('Código de convidado inválido ou vencido.')
  }
}

/** Sessão de convidado encerrada, vencida ou de convidado apagado (a borda corta o pedido). */
export class GuestSessionInvalidError extends DomainError {
  readonly code = 'GUEST_SESSION_INVALID'
  constructor() {
    super('Acesso de convidado encerrado ou vencido.')
  }
}
