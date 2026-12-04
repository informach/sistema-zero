import type {
  NativePublicationBindingEvidenceV2,
  PublicationBindingV2,
  StoredPublicationBindingV2,
} from '@sistemazero/core/multiplayer'

/** Internal verified facts plus the original Auth lease. This is not an HTTP command. */
export interface VerifiedNativePublicationBinding {
  binding: Omit<PublicationBindingV2, 'ownershipVersion'>
  evidence: NativePublicationBindingEvidenceV2
  receiptHash: string
  assertCurrent(): number
}

export interface NativePublicationBindingRepository {
  bindVerified(
    input: VerifiedNativePublicationBinding & { receiptId: string },
  ): Promise<StoredPublicationBindingV2>
  read(publicationId: string, revision: string): Promise<StoredPublicationBindingV2 | null>
}
