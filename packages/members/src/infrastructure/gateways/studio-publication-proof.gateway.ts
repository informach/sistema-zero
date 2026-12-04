import { StudioPublicationProvenanceReplySchema } from '@sistemazero/core/multiplayer'
import type { StudioPublicationProofPort } from '../../domain/ports/studio-publication-binding.port'
import {
  readUniqueStudioPublicationProof,
  type StudioProvenanceHttpOptions,
  StudioProvenanceHttpTransport,
} from './studio-provenance-http'
export class StudioPublicationProofGateway implements StudioPublicationProofPort {
  private readonly transport: StudioProvenanceHttpTransport
  constructor(options: StudioProvenanceHttpOptions) {
    this.transport = new StudioProvenanceHttpTransport(options)
  }
  read(publicationId: string) {
    return readUniqueStudioPublicationProof(
      this.transport,
      publicationId,
      '/hub/internal/studio-publication-provenance',
      (raw) => StudioPublicationProvenanceReplySchema.parse(raw),
      (proof) => proof,
    )
  }
}
