import {
  type ConsentSelection,
  ConsentSelectionSchema,
  type RecordConsentCommand,
  RecordConsentCommandSchema,
} from '@sistemazero/core/consents'
import { ValidationError } from '@sistemazero/core/errors'
import {
  type ParentProfileActor,
  ParentProfileActorSchema,
} from '@sistemazero/core/family-identity'
import {
  type ConsentRepository,
  type SupportProfileActor,
  SupportProfileActorSchema,
} from '../../domain/ports/consent-repository.port'

/** O autor vem da sessão verificada. Texto, finalidade, contexto e sequência ficam no recibo. */
export class ConsentService {
  constructor(private readonly repository: ConsentRepository) {}
  reviewAsOwner(actor: ParentProfileActor, selection: ConsentSelection) {
    return this.repository.reviewAsOwner(
      ParentProfileActorSchema.parse(actor),
      ConsentSelectionSchema.parse(selection),
    )
  }
  recordAsOwner(actor: ParentProfileActor, command: RecordConsentCommand) {
    return this.repository.recordAsOwner(
      ParentProfileActorSchema.parse(actor),
      this.parseCommand(command),
    )
  }
  private parseCommand(command: RecordConsentCommand) {
    const parsed = RecordConsentCommandSchema.safeParse(command)
    if (!parsed.success)
      throw new ValidationError('Revise a decisão e a versão anterior antes de continuar.')
    return parsed.data
  }
  review(actor: ParentProfileActor, selection: ConsentSelection) {
    return this.repository.review(
      ParentProfileActorSchema.parse(actor),
      ConsentSelectionSchema.parse(selection),
    )
  }
  record(actor: ParentProfileActor, command: RecordConsentCommand) {
    return this.repository.record(ParentProfileActorSchema.parse(actor), this.parseCommand(command))
  }
  /** As autorizações da criança que mudaram depois que esta pessoa permitiu. */
  changes(actor: ParentProfileActor, profileId: string) {
    return this.repository.changes(ParentProfileActorSchema.parse(actor), profileId)
  }
  reviewAsSupport(actor: SupportProfileActor, selection: ConsentSelection) {
    return this.repository.reviewAsSupport(
      SupportProfileActorSchema.parse(actor),
      ConsentSelectionSchema.parse(selection),
    )
  }
  /** Suporte só recusa ou retira; o repositório repete a recusa de `allow`. */
  recordAsSupport(actor: SupportProfileActor, command: RecordConsentCommand) {
    return this.repository.recordAsSupport(
      SupportProfileActorSchema.parse(actor),
      this.parseCommand(command),
    )
  }
  current(input: ConsentSelection) {
    return this.repository.current(ConsentSelectionSchema.parse(input))
  }
}
