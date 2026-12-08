import {
  ACTIVITY_MANIFEST_MAX_BYTES,
  type ActivityManifest,
  type ActivityManifestApplyView,
  ActivityManifestApplyViewSchema,
  type ActivityManifestPreviewView,
  ActivityManifestPreviewViewSchema,
  ActivityManifestSchema,
  type ApplyActivityManifestCommand,
  type PreviewActivityManifestCommand,
} from '@sistemazero/core/activity-manifests'
import {
  ActivityRequestError,
  activityErrorMessage,
  activityRequest,
  suggestLibrarySlug,
} from './activity-library'

export class ActivityManifestSourceError extends Error {
  constructor(
    message: string,
    readonly issues: readonly { path: readonly PropertyKey[]; message: string }[] = [],
  ) {
    super(message)
  }
}

/** The browser validates syntax and portability; only the server builds the import preview. */
export function parseActivityManifestSource(
  source: string,
  targetLibraryId: string | null,
): ActivityManifest {
  if (new TextEncoder().encode(source).byteLength > ACTIVITY_MANIFEST_MAX_BYTES)
    throw new ActivityManifestSourceError(
      'O manifesto deve ter até 2 MiB. Divida bibliotecas maiores em arquivos menores.',
    )
  let raw: unknown
  try {
    raw = JSON.parse(source)
  } catch {
    throw new ActivityManifestSourceError(
      'O conteúdo não é um JSON válido. Confira o arquivo ou o texto colado.',
    )
  }
  const parsed = ActivityManifestSchema.safeParse(raw)
  if (!parsed.success)
    throw new ActivityManifestSourceError(
      'Confira os campos do manifesto. Esta versão aceita atividades interativas com orientações em texto, sem anexos ou projetos.',
      parsed.error.issues,
    )
  if (parsed.data.kind === 'activity' && targetLibraryId === null)
    throw new ActivityManifestSourceError(
      'Este arquivo contém uma atividade. Abra a biblioteca que vai recebê-la e use Importar manifesto lá.',
    )
  return parsed.data
}

export const activityManifestItems = (manifest: ActivityManifest) =>
  manifest.kind === 'library' ? manifest.activities : [manifest]

export const activityManifestResolutionKey = (
  kind: 'library' | 'activity',
  sourceNamespace: string,
  key: string,
) => JSON.stringify([kind, sourceNamespace, key])

export async function previewActivityManifest(
  command: PreviewActivityManifestCommand,
  signal?: AbortSignal,
): Promise<ActivityManifestPreviewView> {
  return ActivityManifestPreviewViewSchema.parse(
    await activityRequest<unknown>('/manifests/preview', 'POST', command, signal),
  )
}

export async function applyActivityManifest(
  command: ApplyActivityManifestCommand,
  signal?: AbortSignal,
): Promise<ActivityManifestApplyView> {
  return ActivityManifestApplyViewSchema.parse(
    await activityRequest<unknown>('/manifests/apply', 'POST', command, signal),
  )
}

export type ActivityManifestExportTarget = { kind: 'library' | 'activity'; id: string }

export async function exportActivityManifest(
  target: ActivityManifestExportTarget,
  signal?: AbortSignal,
): Promise<ActivityManifest> {
  const path =
    target.kind === 'library'
      ? `/libraries/${target.id}/manifest`
      : `/activities/${target.id}/manifest`
  const manifest = ActivityManifestSchema.parse(
    await activityRequest<unknown>(path, 'GET', undefined, signal),
  )
  if (manifest.kind !== target.kind) throw new Error('Unexpected manifest kind')
  return manifest
}

export function activityManifestFilename(manifest: ActivityManifest): string {
  const title = manifest.kind === 'library' ? manifest.library.slug : manifest.content.title
  const prefix = manifest.kind === 'library' ? 'biblioteca' : 'atividade'
  return `${prefix}-${suggestLibrarySlug(title) || prefix}.manifesto.json`
}

/** A downloaded file must fit the same byte limit as the file picker and pasted source. */
export function activityManifestDownloadSource(manifest: ActivityManifest): string {
  const encoder = new TextEncoder()
  const readable = `${JSON.stringify(manifest, null, 2)}\n`
  if (encoder.encode(readable).byteLength <= ACTIVITY_MANIFEST_MAX_BYTES) return readable
  const compact = JSON.stringify(manifest)
  if (encoder.encode(compact).byteLength > ACTIVITY_MANIFEST_MAX_BYTES)
    throw new ActivityManifestSourceError(
      'O manifesto excede o limite de 2 MiB e não pode ser baixado neste formato.',
    )
  return compact
}

export function activityManifestErrorMessage(error: unknown): string {
  if (error instanceof ActivityManifestSourceError) return error.message
  return activityErrorMessage(error)
}

export function isActivityManifestPreviewStale(error: unknown): boolean {
  return (
    error instanceof ActivityRequestError &&
    [
      'ACTIVITY_MANIFEST_PREVIEW_STALE',
      'ACTIVITY_MANIFEST_CONFLICT',
      'ACTIVITY_MANIFEST_OPERATION_CONFLICT',
    ].includes(error.code)
  )
}

/** A refusal before commit permits editing; lost responses retain the exact apply command. */
export function isActivityManifestDefinitiveRefusal(error: unknown): boolean {
  return (
    error instanceof ActivityRequestError && [400, 403, 404, 409, 413, 422].includes(error.status)
  )
}
