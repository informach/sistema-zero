import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import {
  PensaActorSchema,
  PensaJsonObjectSchema,
  PensaProjectRevisionSchema,
} from '../pensa/schemas'
import { PensaSubjectSnapshotSchema } from './identity'

/** Immutable payload retained literally; byte/hash verification belongs to the importer. */
export const PensaLegacyRevisionRecordSchema = z
  .strictObject({
    version: z.literal('pensa_revision_legacy_v1'),
    payload: PensaProjectRevisionSchema,
    payloadHashVersion: z.literal('pensa_canonical_json_v1'),
    payloadSha256: Sha256Schema,
    captureSha256: Sha256Schema,
    decisionId: IdentityUuidSchema,
  })
  .readonly()
export type PensaLegacyRevisionRecord = z.infer<typeof PensaLegacyRevisionRecordSchema>

export const PensaHashedCommandSchema = z
  .discriminatedUnion('hashVersion', [
    z.strictObject({
      hashVersion: z.literal('legacy_actor_v1'),
      actor: PensaActorSchema,
      kind: z.string().min(1),
      input: PensaJsonObjectSchema,
      sha256: Sha256Schema,
    }),
    z.strictObject({
      hashVersion: z.literal('subject_v1'),
      author: PensaSubjectSnapshotSchema,
      kind: z.string().min(1),
      input: PensaJsonObjectSchema,
      sha256: Sha256Schema,
    }),
  ])
  .readonly()
export type PensaHashedCommand = z.infer<typeof PensaHashedCommandSchema>

export const PensaStoredObjectSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    projectId: IdentityUuidSchema,
    owner: PensaSubjectSnapshotSchema,
    storageKey: z.string().min(1).max(1024),
    sha256: Sha256Schema,
    bytes: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
    kind: z.enum(['studio_root', 'asset_part', 'checkpoint_root', 'checkpoint_part', 'voice']),
  })
  .readonly()
export type PensaStoredObject = z.infer<typeof PensaStoredObjectSchema>
export const PensaObjectManifestSchema = z
  .strictObject({
    version: z.literal('pensa_objects_v1'),
    id: IdentityUuidSchema,
    projectId: IdentityUuidSchema,
    effectId: IdentityUuidSchema,
    objects: z.array(PensaStoredObjectSchema).readonly(),
    createdAt: InstantSchema,
  })
  .superRefine((manifest, ctx) => {
    const ids = new Set<string>(),
      keys = new Set<string>()
    for (const item of manifest.objects) {
      if (item.projectId !== manifest.projectId || ids.has(item.id) || keys.has(item.storageKey))
        ctx.addIssue({ code: 'custom', message: 'Objeto repetido ou de outro projeto.' })
      ids.add(item.id)
      keys.add(item.storageKey)
    }
  })
  .readonly()
export type PensaObjectManifest = z.infer<typeof PensaObjectManifestSchema>
