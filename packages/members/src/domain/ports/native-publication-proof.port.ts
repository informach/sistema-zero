/** Transport is not authority: the evidence service validates the versioned body. */
export interface NativeStudioPublicationProofPort {
  read(publicationId: string): Promise<unknown>
}
