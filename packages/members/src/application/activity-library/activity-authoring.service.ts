import {
  CreateActivityDraftCommandSchema,
  PreviewActivityDraftCommandSchema,
  PublishActivityDraftCommandSchema,
  RecordEditorialReviewCommandSchema,
  ReserveActivityMaterialCommandSchema,
  SaveActivityDraftCommandSchema,
  WithdrawActivityRevisionCommandSchema,
} from '@sistemazero/core/activity-library'
import { z } from 'zod'
import {
  type EditorialClearance,
  type EditorialPublicationGate,
  NO_EDITORIAL_GATE,
} from '../../domain/ports/editorial-repository.port'
import type { DrizzleActivityLibraryRepository } from '../../infrastructure/persistence/drizzle/activity-library.repository'

type Authoring = Omit<
  DrizzleActivityLibraryRepository,
  | 'listLibraries'
  | 'getLibrary'
  | 'createLibrary'
  | 'updateLibrary'
  | 'changeLibraryState'
  | 'publishedLibraryId'
  | 'listPublishedActivities'
  | 'pinnedRevision'
>

/** Confirmação do material pelo BFF do Admin, depois de reler o objeto e conferir o hash. */
export const ConfirmActivityMaterialCommandSchema = z
  .strictObject({
    materialId: z.uuid(),
    sha256: z.string().regex(/^[0-9a-f]{64}$/),
    mime: z.string().max(100),
    bytes: z.number().int().min(1),
  })
  .readonly()

/**
 * Autoria das atividades: materiais com licença, rascunho, prévia, revisão editorial por outra
 * pessoa da equipe, publicação de revisão imutável e retirada.
 */
export class ActivityAuthoringService {
  constructor(
    private readonly repository: Authoring,
    /** Trava da Publicação: atividade com item na esteira só publica qualificada. */
    private readonly editorial: EditorialPublicationGate = NO_EDITORIAL_GATE,
  ) {}

  listActivities(libraryId: string) {
    return this.repository.listActivities(libraryId)
  }
  getDraft(draftId: string) {
    return this.repository.getDraft(draftId)
  }
  listPreviews(draftId: string) {
    return this.repository.listPreviews(draftId)
  }
  getPreview(previewId: string) {
    return this.repository.getPreview(previewId)
  }
  listReviews(previewId: string) {
    return this.repository.listReviews(previewId)
  }
  listRevisions(activityId: string) {
    return this.repository.listRevisions(activityId)
  }
  listMaterials() {
    return this.repository.listMaterials()
  }
  reserveMaterial(actorId: string, body: unknown) {
    return this.repository.reserveMaterial(
      actorId,
      ReserveActivityMaterialCommandSchema.parse(body),
    )
  }
  confirmMaterial(body: unknown) {
    return this.repository.confirmMaterial(ConfirmActivityMaterialCommandSchema.parse(body))
  }
  createDraft(actorId: string, body: unknown) {
    return this.repository.createDraft(actorId, CreateActivityDraftCommandSchema.parse(body))
  }
  saveDraft(actorId: string, body: unknown) {
    return this.repository.saveDraft(actorId, SaveActivityDraftCommandSchema.parse(body))
  }
  preview(actorId: string, body: unknown) {
    return this.repository.preview(actorId, PreviewActivityDraftCommandSchema.parse(body))
  }
  recordReview(actorId: string, body: unknown) {
    return this.repository.recordReview(actorId, RecordEditorialReviewCommandSchema.parse(body))
  }
  /**
   * A trava da Publicação roda dentro da operação nova: a repetição de um pedido já aplicado
   * devolve o resultado guardado sem conferir nem fechar nada de novo.
   */
  async publish(actorId: string, body: unknown) {
    const cleared: { value?: EditorialClearance } = {}
    const published = await this.repository.publish(
      actorId,
      PublishActivityDraftCommandSchema.parse(body),
      async ({ activityId, goingLive }) => {
        cleared.value = await this.editorial.assertReady('activity', activityId, { goingLive })
      },
    )
    if (cleared.value) await this.editorial.markPublished(cleared.value)
    return published
  }
  withdraw(actorId: string, body: unknown) {
    return this.repository.withdraw(actorId, WithdrawActivityRevisionCommandSchema.parse(body))
  }
}
