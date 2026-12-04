import { NativeStudioPublicationProvenanceReplySchema } from '@sistemazero/core/multiplayer'
import type { NativeStudioPublicationProofPort } from '../../domain/ports/native-publication-proof.port'
import {
  readUniqueStudioPublicationProof,
  type StudioProvenanceHttpOptions,
  StudioProvenanceHttpTransport,
} from './studio-provenance-http'

export class NativeStudioPublicationProofGateway implements NativeStudioPublicationProofPort {
  private readonly transport: StudioProvenanceHttpTransport
  constructor(options: StudioProvenanceHttpOptions) {
    this.transport = new StudioProvenanceHttpTransport(options)
  }
  read(publicationId: string) {
    return readUniqueStudioPublicationProof(
      this.transport,
      publicationId,
      '/hub/internal/studio-publication-native-provenance',
      (raw) => NativeStudioPublicationProvenanceReplySchema.parse(raw),
      (proof) => proof.publication,
    )
  }
}
