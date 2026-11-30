import type {
  PublicationBinding,
  PublicationBindingCandidate,
  StudioPublicationProvenance,
} from '@sistemazero/core/multiplayer'

export interface StudioPublicationProofPort {
  read(publicationId: string): Promise<StudioPublicationProvenance | null>
}
export interface StudioRevisionProof {
  publicationId: string
  revision: string
  sourceHash: string
  artifactHash: string
}
export interface StudioRevisionProofPort {
  read(input: {
    publicationId: string
    revision: string
    ownerHash: string
  }): Promise<StudioRevisionProof | null>
}
export interface StudioProfileOwnershipPort {
  verifyProfileOwnership(accountId: string, profileId: string): Promise<boolean>
}
export interface StoredPublicationBinding {
  binding: PublicationBinding
  receiptId: string
  receiptHash: string
}
export interface StudioPublicationBindingRepository {
  bindVerified(input: {
    binding: PublicationBindingCandidate
    receiptId: string
    receiptHash: string
    createdAt: Date
  }): Promise<StoredPublicationBinding>
}
