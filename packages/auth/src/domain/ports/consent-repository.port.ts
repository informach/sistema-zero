import type {
  ConsentDecision,
  ConsentSelection,
  CurrentConsentState,
  RecordConsentCommand,
} from '@sistemazero/core/consents'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
export interface ConsentRepository {
  record(actor: ParentProfileActor, command: RecordConsentCommand): Promise<ConsentDecision>
  current(selection: ConsentSelection): Promise<CurrentConsentState>
}

export type { CurrentConsentState } from '@sistemazero/core/consents'
