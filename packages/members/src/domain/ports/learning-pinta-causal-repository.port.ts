import type {
  PintaCausalArchivePage,
  PintaCausalAttestation,
  PintaCausalAuthoredFingerprint,
  PintaCausalBackfillAttestation,
  PintaCausalBackfillBinding,
  PintaCausalBinding,
  PintaCausalEntry,
  PintaCausalGalleryPage,
  PintaCausalMember,
  PintaCausalOperation,
  PintaCausalReservePage,
  PintaCausalSnapshotPage,
  PintaCausalStatus,
} from '@sistemazero/core/creations/pinta-causal'
import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import type { LearningCreationContext } from '../creations/learning-creation-context'

export interface LearningPintaStoredItem {
  entry: PintaCausalEntry
  storageRef: string
}
export interface LearningPintaOperationStatus {
  status: PintaCausalStatus
  uploadBytes: Record<string, number>
}
export interface LearningPintaMemberSource {
  member: PintaCausalMember
  binding: PintaCausalBinding
  baseStorageRef: string | null
  baseEntry: PintaCausalEntry | null
  remaps: { sheetId: string; operation: Extract<PintaCausalOperation, { type: 'remap' }> }[]
  remapSheetIds: string[]
  inverseOf?: string
  inverse?: {
    baseRevision: number
    baseSha256: string | null
    restoredSha256: string | null
    restoredAuthoredFingerprint?: PintaCausalAuthoredFingerprint
  } | null
}

/** Coordenadas/clock não são comandos. A aplicação atesta identidade e produto antes da porta. */
export interface LearningPintaCausalRepository {
  page(
    context: LearningCreationContext,
    input: { epoch?: string; cursor?: string; reader: number },
  ): Promise<PintaCausalSnapshotPage>
  archivePage(
    context: LearningCreationContext,
    input: { epoch?: string; cursor?: string },
  ): Promise<PintaCausalArchivePage>
  galleryPage(
    context: LearningCreationContext,
    input: { epoch?: string; cursor?: string },
  ): Promise<PintaCausalGalleryPage>
  item(
    context: LearningCreationContext,
    input: { epoch: string; itemId: string; revision: number; reader: number },
  ): Promise<LearningPintaStoredItem>
  archiveItem(
    context: LearningCreationContext,
    input: { epoch: string; itemId: string; revision: number },
  ): Promise<{ archive: LearningPintaStoredItem }>
  galleryItem(
    context: LearningCreationContext,
    input: { itemId: string; revision: number },
  ): Promise<LearningPintaStoredItem>
  backfillTicket(
    context: LearningCreationContext,
    input: { epoch: string; itemId: string; revision: number; reader: number },
  ): Promise<LearningPintaStoredItem & { binding: PintaCausalBackfillBinding }>
  backfillAttest(
    context: LearningCreationContext,
    input: PintaCausalBackfillAttestation,
  ): Promise<{ entry: PintaCausalEntry }>
  reserve(
    context: LearningCreationContext,
    input: PintaCausalReservePage,
  ): Promise<LearningPintaOperationStatus>
  status(
    context: LearningCreationContext,
    input: { opId: string; cursor?: string },
  ): Promise<LearningPintaOperationStatus>
  member(
    context: LearningCreationContext,
    input: { opId: string; itemId: string },
  ): Promise<LearningPintaMemberSource>
  attest(
    context: LearningCreationContext,
    input: PintaCausalAttestation,
    pedagogicalContent?: PedagogicalVerifiedContent,
  ): Promise<{ verified: boolean }>
  abort(
    context: LearningCreationContext,
    input: { opId: string },
  ): Promise<LearningPintaOperationStatus>
  commit(
    context: LearningCreationContext,
    input: { opId: string },
  ): Promise<LearningPintaOperationStatus>
}
