import type {
  PensaParticipantFacts,
  PensaParticipantFactsRequest,
} from '@sistemazero/core/pensa-participant-facts'
/** Fatos somente; participação aceita, escopo e licença continuam no ledger Members. */
export interface PensaParticipantFactsRepository {
  read(request: PensaParticipantFactsRequest): Promise<PensaParticipantFacts>
}
