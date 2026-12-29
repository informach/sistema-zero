import { z } from 'zod'
import { Sha256Schema } from '../contracts'

/**
 * Virada, lote V4: o contrato privado entre o Members e o trabalhador de bytes do member-shell
 * (`/members/internal/creation-source-cut/objects/{claim,measure}`, token interno, fora do
 * gateway público). O trabalhador copia a chave V1 para a canônica e mede os dois lados; o
 * Members compõe o recibo e só aceita bytes idênticos.
 */
export const CREATION_HISTORY_OBJECTS_PATH = '/members/internal/creation-source-cut/objects'

export const CreationHistoryObjectClaimSchema = z.strictObject({
  after: z
    .string()
    .regex(/^[0-9a-f]{64}:[0-9a-f]{64}:[0-9a-f]{64}$/)
    .nullable(),
  limit: z.number().int().min(1).max(100),
})
export type CreationHistoryObjectClaim = z.infer<typeof CreationHistoryObjectClaimSchema>

export const CreationHistoryObjectEntrySchema = z.strictObject({
  sourceKeyHash: Sha256Schema,
  targetKeyHash: Sha256Schema,
  /** O plano liga o objeto à linha V1 (id e revisão): uma chave reaproveitada tem outro plano. */
  planHash: Sha256Schema,
  sourceKey: z.string().startsWith('creations/').max(1024),
  targetKey: z
    .string()
    .regex(/^subject-(?:lesson-)?creations\/v1\//)
    .max(1024),
  tool: z.string().min(1).max(32),
  role: z.enum(['main', 'part']),
  codec: z.string().min(1).max(32),
})
export type CreationHistoryObjectEntry = z.infer<typeof CreationHistoryObjectEntrySchema>
export const CreationHistoryObjectClaimResultSchema = z.strictObject({
  entries: z.array(CreationHistoryObjectEntrySchema).min(1).max(100),
})

/** O que o trabalhador mede: os dois lados, depois de copiar. */
export const CreationHistoryObjectMeasurementSchema = z.strictObject({
  sourceGzipSha256: Sha256Schema,
  targetGzipSha256: Sha256Schema,
  sourceJsonSha256: Sha256Schema,
  targetJsonSha256: Sha256Schema,
  sourceBytes: z.number().int().min(1).max(2147483647),
  targetBytes: z.number().int().min(1).max(2147483647),
})
export type CreationHistoryObjectMeasurement = z.infer<
  typeof CreationHistoryObjectMeasurementSchema
>
export const CreationHistoryObjectMeasureSchema = z.strictObject({
  sourceKeyHash: Sha256Schema,
  targetKeyHash: Sha256Schema,
  planHash: Sha256Schema,
  measurement: CreationHistoryObjectMeasurementSchema,
})
export const CreationHistoryObjectMeasureResultSchema = z.strictObject({
  state: z.enum(['measured', 'replayed']),
})
