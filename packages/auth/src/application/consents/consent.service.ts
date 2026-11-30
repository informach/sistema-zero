import {
  type ConsentSelection,
  ConsentSelectionSchema,
  type RecordConsentCommand,
  RecordConsentCommandSchema,
} from '@sistemazero/core/consents'
import {
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import type { ConsentRepository } from '../../domain/ports/consent-repository.port'

/** O autor vem da sessão verificada. Texto, finalidade, contexto e sequência ficam no recibo. */
export class ConsentService {
  constructor(private readonly repository: ConsentRepository) {}
  record(actor: ParentProfileActor, command: RecordConsentCommand) {
    return this.repository.record(
      ParentProfileActorSchema.parse(actor),
      RecordConsentCommandSchema.parse(command),
    )
  }
  current(input: ConsentSelection) {
    return this.repository.current(ConsentSelectionSchema.parse(input))
  }
}
