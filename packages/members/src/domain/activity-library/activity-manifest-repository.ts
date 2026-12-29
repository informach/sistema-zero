import type {
  ActivityManifest,
  ActivityManifestApplyView,
  ActivityManifestPreviewView,
  ApplyActivityManifestCommand,
  PreviewActivityManifestCommand,
} from '@sistemazero/core/activity-manifests'

/** Porta editorial: não oferece publicação, concessão de acesso nem escrita de progresso. */
export interface ActivityManifestRepository {
  preview(command: PreviewActivityManifestCommand): Promise<ActivityManifestPreviewView>
  apply(actorId: string, command: ApplyActivityManifestCommand): Promise<ActivityManifestApplyView>
  exportLibrary(libraryId: string): Promise<ActivityManifest>
  exportActivity(activityId: string): Promise<ActivityManifest>
}
