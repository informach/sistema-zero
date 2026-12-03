import {
  type PensaParticipantFactsRequest,
  PensaParticipantFactsRequestSchema,
} from '@sistemazero/core/pensa-participant-facts'
import type { PensaParticipantFactsRepository } from '../../domain/ports/pensa-participant-facts.port'
export class ReadPensaParticipantFactsService {
  constructor(private readonly repository: PensaParticipantFactsRepository) {}
  execute(input: PensaParticipantFactsRequest) {
    return this.repository.read(PensaParticipantFactsRequestSchema.parse(input))
  }
}
