import type {
  ConsentDecision,
  ConsentSelection,
  CurrentConsentState,
  ParentConsentReview,
  RecordConsentCommand,
} from '@sistemazero/core/consents'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { RegularSessionActor } from './regular-session-step-up-repository.port'

/**
 * Sessão de suporte em nome do responsável: o alvo é a conta impersonada e o ator real vem do
 * `x-auth-impersonator-id`. Só nega ou retira; a família de impersonação é conferida no banco.
 */
export const SupportProfileActorSchema = z
  .strictObject({ userId: IdentityUuidSchema, impersonatorUserId: IdentityUuidSchema })
  .refine((value) => value.userId !== value.impersonatorUserId)
export type SupportProfileActor = z.infer<typeof SupportProfileActorSchema>

export interface ConsentRepository {
  reviewAsOwner(
    actor: RegularSessionActor,
    selection: ConsentSelection,
  ): Promise<ParentConsentReview>
  recordAsOwner(actor: RegularSessionActor, command: RecordConsentCommand): Promise<ConsentDecision>
  review(actor: ParentProfileActor, selection: ConsentSelection): Promise<ParentConsentReview>
  record(actor: ParentProfileActor, command: RecordConsentCommand): Promise<ConsentDecision>
  reviewAsSupport(
    actor: SupportProfileActor,
    selection: ConsentSelection,
  ): Promise<ParentConsentReview>
  recordAsSupport(
    actor: SupportProfileActor,
    command: RecordConsentCommand,
  ): Promise<ConsentDecision>
  current(selection: ConsentSelection): Promise<CurrentConsentState>
}

export type { CurrentConsentState } from '@sistemazero/core/consents'
