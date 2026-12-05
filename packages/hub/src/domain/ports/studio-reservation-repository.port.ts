import type {
  NativeStudioPublicationProvenanceReply,
  StudioPublicationProvenanceReply,
} from '@sistemazero/core/multiplayer'
import type { LearningPublicationAuthority } from '../showcase/learning-publication-authority'
import type { Thread } from '../thread/thread'

export interface StudioPublicationProofRepository {
  readNativeProvenance(
    publicationId: string,
    audience: 'kids' | 'adult',
  ): Promise<NativeStudioPublicationProvenanceReply>
  readProvenance(
    publicationId: string,
    audience: 'kids' | 'adult',
  ): Promise<StudioPublicationProvenanceReply>
}

export interface StudioReservationInput {
  learningAuthority?: LearningPublicationAuthority
  id: string
  scopeKey: string
  idempotencyKey: string
  authorId: string
  accountId: string | null
  /** Omitted only by legacy callers. Never infer a historical author's kind from its UUID. */
  authorIdentity?: 'profile' | 'account'
  audience: 'kids' | 'adult'
  context: string
  semanticHash: string
  snapshotHash: string
  /** Only the Members-signed live snapshot supplies an ID. Other IDs are server allocated. */
  livePlayId?: string
  now: Date
}

export type StudioReservationOutcome =
  | { state: 'reserved'; reservationId: string; playId: string; snapshotHash: string }
  | { state: 'finalized'; thread: Thread; deduped: true }
  | { state: 'retired'; playId: string; thread: Thread | null }
  /** O projeto já tem post: a próxima publicação ATUALIZA este, sem reserva. */
  | { state: 'existing'; playId: string; thread: Thread }
