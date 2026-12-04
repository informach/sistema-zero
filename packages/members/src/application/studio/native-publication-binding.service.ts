import { randomUUID } from 'node:crypto'
import type { NativePublicationBindingRepository } from '../../domain/ports/native-publication-binding.port'
import type { NativePublicationEvidenceService } from './native-publication-evidence.service'

/** Prepared native writer. Operational callers must first migrate policy and quota consumers. */
export class NativePublicationBindingService {
  constructor(
    private readonly deps: {
      verifier: Pick<NativePublicationEvidenceService, 'verify'>
      bindings: NativePublicationBindingRepository
      newId?: () => string
    },
  ) {}

  async resolveWithReceipt(publicationId: string, revision: string) {
    const verified = await this.deps.verifier.verify(publicationId, revision)
    verified.assertCurrent()
    return this.deps.bindings.bindVerified({
      binding: verified.binding,
      evidence: verified.evidence,
      receiptHash: verified.receiptHash,
      assertCurrent: verified.assertCurrent,
      receiptId: (this.deps.newId ?? randomUUID)(),
    })
  }
}
