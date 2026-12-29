import type {
  SubjectDomainMetadataSnapshotSchema,
  SubjectDomainReviewReceipt,
} from '@sistemazero/core/subject-domain-origin'
import type { z } from 'zod'
import type {
  JourneyHistoryReviewContext,
  JourneyReviewApplySchema,
  JourneyReviewSelectionSchema,
} from '../gamification/journey-history-review'

/**
 * Virada, lote V3 (ancoragem das criações). Tudo opcional: sem opções, a aplicação é a da revisão
 * da Jornada, byte a byte.
 */
/** Lote V3 (opt-in): o limite do inventário e a corrupção viram erros de domínio distintos. */
export interface JourneyReviewPreviewOptions {
  labelInventoryFailures?: boolean
}
export interface JourneyReviewApplyOptions extends JourneyReviewPreviewOptions {
  /** `lock_if_present`: tranca e confere a linha canônica do perfil se existir; nunca cria. */
  learnerProfile?: 'materialize' | 'lock_if_present'
  /**
   * Espera máxima por trava (ms), em toda a transação (as contas inclusive); a trava que vence, o
   * impasse e o LOCK TABLE das tabelas que passa do prazo viram `JourneyHistoryReviewBusyError`.
   */
  lockTimeoutMs?: number
  /** Depois das travas de conta, perfil, cota e gamificação, antes de travar as tabelas. */
  beforeTableLock?: (tx: unknown, before: () => Promise<void>) => Promise<void>
  /** As tabelas dos domínios acabaram de ficar em SHARE (medida da espera dos gravadores). */
  onTablesLocked?: () => void
}

export interface JourneyHistoryReviewRepository {
  preview(
    context: JourneyHistoryReviewContext,
    selection: z.infer<typeof JourneyReviewSelectionSchema>,
    options?: JourneyReviewPreviewOptions,
  ): Promise<{
    snapshots: z.infer<typeof SubjectDomainMetadataSnapshotSchema>[]
    expectedSnapshots: z.infer<typeof JourneyReviewApplySchema>['expectedSnapshots']
  }>
  apply(
    context: JourneyHistoryReviewContext,
    command: z.infer<typeof JourneyReviewApplySchema>,
    options?: JourneyReviewApplyOptions,
  ): Promise<{ state: 'applied' | 'replayed'; receipts: SubjectDomainReviewReceipt[] }>
}
