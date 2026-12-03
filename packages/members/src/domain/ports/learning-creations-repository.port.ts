import type {
  PintaPaletteBase,
  PintaPaletteCommitProof,
  PintaPaletteHead,
  PintaPaletteTicket,
} from '@sistemazero/core/creations/pinta-palette-writer'
import type { StudioSealedReceipt } from '@sistemazero/core/creations/studio-sealed-storage'
import type {
  StudioSealedBase,
  StudioSealedCommitProof,
  StudioSealedHead,
  StudioSealedTicket,
} from '@sistemazero/core/creations/studio-sealed-writer'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type {
  CreationPartRef,
  CreationRecord,
  CreationSummary,
  ProductCreationTool,
} from '../creations/creation'
import type {
  CreationCommitResult,
  CreationDeleteResult,
  CreationListCursor,
  CreationListPage,
  CreationUploadInput,
  CreationUploadReservation,
  CreationUsage,
} from './creations-repository.port'

type Item = { tool: ProductCreationTool; itemId: string }
export type LearningCreationUpload = Omit<
  CreationUploadInput,
  'userId' | 'accountId' | 'now' | 'tool'
> &
  Item
export type LearningCreationCommit = Item & {
  revision: number
  limits: CreationUploadInput['limits']
  uploadedParts?: readonly string[]
  verifiedPartHashes?: readonly string[]
  verifiedFormatVersion?: number
  paletteProof?: PintaPaletteCommitProof
  studioProof?: StudioSealedCommitProof
}
export type LearningCreationDelete = Item & {
  baseRevision: number
  maxFormatVersion?: number
  paletteWrite?: PintaPaletteBase
  studioSeal?: StudioSealedBase
}
export type LearningCreationDownload = {
  storageKey: string
  revision: number
  bytes: number
  summary: CreationSummary
  parts: CreationPartRef[]
}

/** Fonte factual obrigatória a cada operação. Produto e licença continuam na aplicação. */
export interface LearningCreationsRepository {
  list(
    context: LearningStorageContext,
    query: { tool: ProductCreationTool; limit: number; cursor?: CreationListCursor },
  ): Promise<CreationListPage>
  get(context: LearningStorageContext, query: Item): Promise<CreationRecord | null>
  usage(context: LearningStorageContext): Promise<CreationUsage>
  reserve(
    context: LearningStorageContext,
    input: LearningCreationUpload,
  ): Promise<CreationUploadReservation>
  commit(
    context: LearningStorageContext,
    input: LearningCreationCommit,
  ): Promise<CreationCommitResult>
  remove(
    context: LearningStorageContext,
    input: LearningCreationDelete,
  ): Promise<CreationDeleteResult>
  paletteHead(
    context: LearningStorageContext,
  ): Promise<{ paletteHead: PintaPaletteHead; download: LearningCreationDownload | null }>
  paletteTicket(
    context: LearningStorageContext,
    input: { nonce: string; revision: number },
  ): Promise<
    | { committed: true; paletteHead: PintaPaletteHead; item: CreationSummary }
    | { committed: false; ticket: PintaPaletteTicket }
  >
  studioHead(
    context: LearningStorageContext,
    input: { itemId: string },
  ): Promise<{ studioHead: StudioSealedHead }>
  studioTicket(
    context: LearningStorageContext,
    input: { itemId: string; nonce: string; revision: number },
  ): Promise<
    | {
        committed: true
        studioHead: StudioSealedHead
        item: CreationSummary
        studioSealReceipt: StudioSealedReceipt
      }
    | { committed: false; ticket: StudioSealedTicket }
  >
}
