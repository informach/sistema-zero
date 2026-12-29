import {
  CreateActivityDraftCommandSchema,
  PreviewActivityDraftCommandSchema,
  PublishActivityDraftCommandSchema,
  parseActivityAuthoringQuery,
  RecordEditorialReviewCommandSchema,
  ReserveActivityMaterialCommandSchema,
  SaveActivityDraftCommandSchema,
  WithdrawActivityRevisionCommandSchema,
} from '@sistemazero/core/activity-library'
import { validateGuidePlanningReference } from '@sistemazero/core/pedagogical-guide/planning'
import { z } from 'zod'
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
  constructor(private readonly repository: Authoring) {}

  listActivities(libraryId: string, query: unknown = {}) {
    return this.repository.listActivities(libraryId, parseActivityAuthoringQuery(query))
  }
  getActivitySummary(libraryId: string, activityId: string) {
    return this.repository.getActivitySummary(libraryId, activityId)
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
  listMaterials(query: unknown = {}) {
    return this.repository.listMaterials(parseActivityAuthoringQuery(query))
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
    const command = SaveActivityDraftCommandSchema.parse(body)
    for (const classification of command.content.record?.pedagogicalClassifications ?? []) {
      if (!classification.guidePlanning) continue
      const issue = validateGuidePlanningReference(
        classification.guidePlanning,
        classification.ageBand,
      )
      if (issue)
        throw new z.ZodError([
          {
            code: 'custom',
            path: ['content', 'record', 'pedagogicalClassifications'],
            message: issue,
          },
        ])
    }
    return this.repository.saveDraft(actorId, command)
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
    return this.repository.publish(actorId, PublishActivityDraftCommandSchema.parse(body))
  }
  withdraw(actorId: string, body: unknown) {
    return this.repository.withdraw(actorId, WithdrawActivityRevisionCommandSchema.parse(body))
  }
}
