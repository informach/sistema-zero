import {
  ApplyActivityManifestCommandSchema,
  PreviewActivityManifestCommandSchema,
} from '@sistemazero/core/activity-manifests'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { ActivityManifestRepository } from '../../domain/activity-library/activity-manifest-repository'

/** Apenas autoria administrativa; a identidade do ator é a sessão regular conferida na rota. */
export class ActivityManifestService {
  constructor(private readonly repository: ActivityManifestRepository) {}

  preview(body: unknown) {
    return this.repository.preview(PreviewActivityManifestCommandSchema.parse(body))
  }
  apply(actorId: string, body: unknown) {
    return this.repository.apply(
      IdentityUuidSchema.parse(actorId),
      ApplyActivityManifestCommandSchema.parse(body),
    )
  }
  exportLibrary(libraryId: string) {
    return this.repository.exportLibrary(IdentityUuidSchema.parse(libraryId))
  }
  exportActivity(activityId: string) {
    return this.repository.exportActivity(IdentityUuidSchema.parse(activityId))
  }
}
