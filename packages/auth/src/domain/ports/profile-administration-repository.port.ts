import type {
  EditParentProfileDetailsCommand,
  ParentProfileDetails,
  ParentProfileDetailsReceipt,
  VerifiedActor,
} from '@sistemazero/core/family-identity'

/** Administração por guarda atual. A propriedade financeira não concede esta autoridade. */
export interface ProfileAdministrationRepository {
  read(actor: VerifiedActor, profileId: string): Promise<ParentProfileDetails | null>
  edit(
    actor: VerifiedActor,
    profileId: string,
    command: EditParentProfileDetailsCommand,
    requestHash: string,
  ): Promise<ParentProfileDetailsReceipt | null>
}
