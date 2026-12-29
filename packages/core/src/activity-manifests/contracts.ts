import { z } from 'zod'
import { Sha256Schema, VersionSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { ACTIVITY_MANIFEST_ACTIVITIES_MAX, ACTIVITY_MANIFEST_COMMAND_MAX_BYTES } from './limits'
import {
  ActivityManifestKeySchema,
  ActivityManifestMetadataSchema,
  ActivityManifestNamespaceSchema,
  ActivityManifestSchema,
  activityManifestEntries,
  boundedActivityManifestJson,
  PortableActivityContentSchema,
} from './schemas'

const targetFields = {
  manifest: ActivityManifestSchema,
  targetLibraryId: IdentityUuidSchema.nullable(),
}
const targetIssue = (
  value: { manifest: { kind: 'library' | 'activity' }; targetLibraryId: string | null },
  ctx: z.RefinementCtx,
) => {
  if (value.manifest.kind === 'activity' && value.targetLibraryId === null)
    ctx.addIssue({
      code: 'custom',
      path: ['targetLibraryId'],
      message: 'Escolha a biblioteca de destino para importar uma atividade individual.',
    })
}
const commandBound = () =>
  boundedActivityManifestJson(
    ACTIVITY_MANIFEST_COMMAND_MAX_BYTES,
    'O comando de importação excede o limite permitido.',
  )
export const PreviewActivityManifestCommandSchema = commandBound().pipe(
  z.strictObject(targetFields).superRefine(targetIssue).readonly(),
)
export type PreviewActivityManifestCommand = z.infer<typeof PreviewActivityManifestCommandSchema>

export const ActivityManifestResolutionSchema = z
  .strictObject({
    kind: z.enum(['library', 'activity']),
    sourceNamespace: ActivityManifestNamespaceSchema,
    key: ActivityManifestKeySchema,
    action: z.enum(['keep', 'replace']),
  })
  .readonly()
export type ActivityManifestResolution = z.infer<typeof ActivityManifestResolutionSchema>
export function activityManifestResolutionIdentity(
  value: Pick<ActivityManifestResolution, 'kind' | 'sourceNamespace' | 'key'>,
) {
  return `${value.kind}:${value.sourceNamespace}:${value.key}`
}
export const ApplyActivityManifestCommandSchema = commandBound().pipe(
  z
    .strictObject({
      ...targetFields,
      operationId: IdentityUuidSchema,
      expectedFingerprint: Sha256Schema,
      resolutions: z
        .array(ActivityManifestResolutionSchema)
        .max(ACTIVITY_MANIFEST_ACTIVITIES_MAX + 1)
        .readonly(),
    })
    .superRefine((value, ctx) => {
      targetIssue(value, ctx)
      const allowed = new Set(
        activityManifestEntries(value.manifest).map((entry) =>
          activityManifestResolutionIdentity({ kind: 'activity', ...entry }),
        ),
      )
      if (value.manifest.kind === 'library')
        allowed.add(
          activityManifestResolutionIdentity({
            kind: 'library',
            sourceNamespace: value.manifest.sourceNamespace,
            key: value.manifest.key,
          }),
        )
      const seen = new Set<string>()
      for (const [index, resolution] of value.resolutions.entries()) {
        const key = activityManifestResolutionIdentity(resolution)
        if (seen.has(key) || !allowed.has(key))
          ctx.addIssue({
            code: 'custom',
            path: ['resolutions', index],
            message: 'A decisão precisa corresponder a um item do manifesto, uma única vez.',
          })
        seen.add(key)
      }
    })
    .readonly(),
)
export type ApplyActivityManifestCommand = z.infer<typeof ApplyActivityManifestCommandSchema>

export const ActivityManifestImportStatusSchema = z.enum([
  'create',
  'update',
  'unchanged',
  'conflict',
])
export type ActivityManifestImportStatus = z.infer<typeof ActivityManifestImportStatusSchema>
const allowedActions = z
  .array(z.enum(['keep', 'replace']))
  .max(2)
  .refine((items) => new Set(items).size === items.length)
  .readonly()
const reason = z.string().min(1).max(2000).nullable()
const sourceFields = {
  sourceNamespace: ActivityManifestNamespaceSchema,
  key: ActivityManifestKeySchema,
}
export const ActivityManifestPreviewViewSchema = z
  .strictObject({
    fingerprint: Sha256Schema,
    manifestKind: z.enum(['library', 'activity']),
    library: z
      .strictObject({
        libraryId: IdentityUuidSchema.nullable(),
        status: ActivityManifestImportStatusSchema,
        sourceNamespace: ActivityManifestNamespaceSchema.nullable(),
        key: ActivityManifestKeySchema.nullable(),
        current: ActivityManifestMetadataSchema.nullable(),
        incoming: ActivityManifestMetadataSchema.nullable(),
        allowedActions,
        reason,
      })
      .readonly(),
    items: z
      .array(
        z
          .strictObject({
            ...sourceFields,
            contentVersion: VersionSchema,
            title: z.string().min(1).max(160),
            status: ActivityManifestImportStatusSchema,
            activityId: IdentityUuidSchema.nullable(),
            draftId: IdentityUuidSchema.nullable(),
            draftVersion: VersionSchema.nullable(),
            currentContent: PortableActivityContentSchema.nullable(),
            allowedActions,
            reason,
          })
          .readonly(),
      )
      .min(1)
      .max(ACTIVITY_MANIFEST_ACTIVITIES_MAX)
      .readonly(),
  })
  .readonly()
export type ActivityManifestPreviewView = z.infer<typeof ActivityManifestPreviewViewSchema>

export const ActivityManifestApplyStatusSchema = z.enum(['created', 'updated', 'unchanged', 'kept'])
export const ActivityManifestApplyViewSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    libraryId: IdentityUuidSchema,
    libraryStatus: ActivityManifestApplyStatusSchema,
    items: z
      .array(
        z
          .strictObject({
            ...sourceFields,
            activityId: IdentityUuidSchema,
            draftId: IdentityUuidSchema,
            status: ActivityManifestApplyStatusSchema,
          })
          .readonly(),
      )
      .min(1)
      .max(ACTIVITY_MANIFEST_ACTIVITIES_MAX)
      .readonly(),
  })
  .readonly()
export type ActivityManifestApplyView = z.infer<typeof ActivityManifestApplyViewSchema>
