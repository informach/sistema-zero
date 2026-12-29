import {
  type ActivityTrackImportPreview,
  type ActivityTrackImportResult,
  type ApplyActivityTrackImportCommand,
  ApplyActivityTrackImportCommandSchema,
  type PreviewActivityTrackImportCommand,
  PreviewActivityTrackImportCommandSchema,
} from '@sistemazero/core/activity-manifests'
import { ValidationError } from '@sistemazero/core/errors'

export interface ActivityTrackImportRepository {
  preview(command: PreviewActivityTrackImportCommand): Promise<ActivityTrackImportPreview>
  apply(
    actorId: string,
    command: ApplyActivityTrackImportCommand,
  ): Promise<ActivityTrackImportResult>
}

/** References already imported activities; creates only normal editable track drafts. */
export class ActivityTrackImportService {
  constructor(private readonly repository: ActivityTrackImportRepository) {}
  preview(raw: unknown) {
    const parsed = PreviewActivityTrackImportCommandSchema.safeParse(raw)
    if (!parsed.success)
      throw new ValidationError('Confira o índice de trilhas e as bibliotecas escolhidas.')
    return this.repository.preview(parsed.data)
  }
  apply(actorId: string, raw: unknown) {
    const parsed = ApplyActivityTrackImportCommandSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Confira a importação das trilhas novamente.')
    return this.repository.apply(actorId, parsed.data)
  }
}
