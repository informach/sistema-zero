import { z } from 'zod'
import { AgeBandSchema } from '../age-bands'
import { BAND_TRACK_MAX_ITEMS } from '../band-tracks'
import { IdentityUuidSchema } from '../identity'
import {
  ActivityManifestKeySchema,
  ActivityManifestNamespaceSchema,
  boundedActivityManifestJson,
} from './schemas'

export const ACTIVITY_TRACK_IMPORT_MAX_BYTES = 262_144
const keys = (max: number) =>
  z
    .array(ActivityManifestKeySchema)
    .max(max)
    .refine((values) => new Set(values).size === values.length)
const sourceKeys = z.array(z.string().min(1).max(160)).max(80)
const band = AgeBandSchema.exclude(['realizador'])

/** Índice editorial do acervo, sem gabaritos. A faixa é sugestão para a revisão da trilha. */
export const ActivityTrackImportIndexSchema = boundedActivityManifestJson(
  ACTIVITY_TRACK_IMPORT_MAX_BYTES,
  'O índice de trilhas deve ter até 256 KiB.',
).pipe(
  z.strictObject({
    schemaVersion: z.literal(1),
    sourceNamespace: ActivityManifestNamespaceSchema,
    source: z.strictObject({
      repository: z
        .string()
        .regex(/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/)
        .max(120),
      commit: z.string().regex(/^[a-f0-9]{40}$/),
      path: z.string().min(1).max(240),
      capturedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
    tracks: z
      .array(
        z
          .strictObject({
            id: ActivityManifestKeySchema,
            title: z.string().trim().min(3).max(120),
            label: z.string().min(1).max(120),
            olympiad: z.enum(['olitef', 'canguru', 'obmep', 'mirim']),
            level: z.string().min(1).max(120),
            grades: z.array(z.number().int().min(2).max(12)).min(1).max(11),
            bankSeed: z.number().int(),
            description: z.string().trim().min(10).max(500),
            skills: sourceKeys,
            path: sourceKeys,
            ageBand: band,
            activityKeys: keys(BAND_TRACK_MAX_ITEMS).min(1),
            recoveryActivityKeys: keys(80),
            deepChallengeKeys: keys(58),
            diagnosticActivityKey: ActivityManifestKeySchema,
            examActivityKey: ActivityManifestKeySchema,
          })
          .superRefine((track, ctx) => {
            if (track.path.length !== track.activityKeys.length)
              ctx.addIssue({
                code: 'custom',
                message: 'A ordem de origem e as referências precisam ter o mesmo tamanho.',
              })
            if (
              track.activityKeys.includes(track.diagnosticActivityKey) ||
              track.activityKeys.includes(track.examActivityKey)
            )
              ctx.addIssue({
                code: 'custom',
                message: 'Bancos reservados não entram na trilha de prática.',
              })
          }),
      )
      .min(1)
      .max(30)
      .refine((tracks) => new Set(tracks.map((track) => track.id)).size === tracks.length),
  }),
)
export type ActivityTrackImportIndex = z.infer<typeof ActivityTrackImportIndexSchema>

const command = {
  index: ActivityTrackImportIndexSchema,
  /** null procura em todas; a escolha explícita resolve uma origem importada em mais de um destino. */
  libraryIds: z
    .array(IdentityUuidSchema)
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length)
    .nullable()
    .default(null),
}
export const PreviewActivityTrackImportCommandSchema = z.strictObject(command)
export const ApplyActivityTrackImportCommandSchema = z.strictObject({
  ...command,
  operationId: IdentityUuidSchema,
  expectedFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
})
export type PreviewActivityTrackImportCommand = z.infer<
  typeof PreviewActivityTrackImportCommandSchema
>
export type ApplyActivityTrackImportCommand = z.infer<typeof ApplyActivityTrackImportCommandSchema>

export const ActivityTrackImportPreviewSchema = z.strictObject({
  fingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  sourceNamespace: ActivityManifestNamespaceSchema,
  canApply: z.boolean(),
  libraries: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        title: z.string(),
        selected: z.boolean(),
      }),
    )
    .max(100),
  tracks: z
    .array(
      z.strictObject({
        key: ActivityManifestKeySchema,
        trackId: IdentityUuidSchema,
        title: z.string(),
        suggestedBand: band,
        /** Faixa dos itens importados; null é uma trilha livre quando há mais de uma faixa. */
        ageBand: band.nullable(),
        status: z.enum(['create', 'existing', 'blocked']),
        itemCount: z.number().int().min(1).max(BAND_TRACK_MAX_ITEMS),
        existingTitle: z.string().nullable(),
        existingStatus: z.enum(['draft', 'published']).nullable(),
        missingKeys: keys(BAND_TRACK_MAX_ITEMS),
        ambiguousKeys: keys(BAND_TRACK_MAX_ITEMS),
        reservedKeys: keys(BAND_TRACK_MAX_ITEMS),
        differentBandKeys: keys(BAND_TRACK_MAX_ITEMS),
      }),
    )
    .min(1)
    .max(30),
})
export type ActivityTrackImportPreview = z.infer<typeof ActivityTrackImportPreviewSchema>

export const ActivityTrackImportResultSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  tracks: z
    .array(
      z.strictObject({
        key: ActivityManifestKeySchema,
        trackId: IdentityUuidSchema,
        status: z.enum(['created', 'kept']),
        itemCount: z.number().int().nonnegative().max(BAND_TRACK_MAX_ITEMS),
      }),
    )
    .min(1)
    .max(30),
})
export type ActivityTrackImportResult = z.infer<typeof ActivityTrackImportResultSchema>
