import { DomainError } from '@sistemazero/core/errors'
export class PensaParticipantFactsUnavailableError extends DomainError {
  readonly code = 'PENSA_PARTICIPANT_FACTS_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir os fatos atuais do participante.')
  }
}
