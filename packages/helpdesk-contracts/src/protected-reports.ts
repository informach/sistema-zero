import { InstantSchema, Sha256Schema } from '@sistemazero/core/contracts'
import { HubSubjectSnapshotSchema } from '@sistemazero/core/hub-moderation-delivery'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { LearningDeliveryActorSchema } from '@sistemazero/core/learning-identity'
import { z } from 'zod'

export const ProtectedHubTargetSchema = z
  .strictObject({
    kind: z.enum(['thread', 'comment']),
    id: IdentityUuidSchema,
  })
  .readonly()
export const ProtectedHubReportCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    target: ProtectedHubTargetSchema,
    reason: z.string().trim().min(1).max(1000),
  })
  .readonly()
export type ProtectedHubReportCommand = z.infer<typeof ProtectedHubReportCommandSchema>
export const ProtectedHubReportBodySchema = z
  .strictObject({ operationId: IdentityUuidSchema, reason: z.string().trim().min(1).max(1000) })
  .readonly()

/** Fonte privada: o texto da denúncia nunca entra no Hub. */
export const ProtectedHubTargetRequestSchema = z
  .strictObject({
    purpose: z.literal('protected_hub_report_target_v1'),
    operationId: IdentityUuidSchema,
    actor: LearningDeliveryActorSchema,
    target: ProtectedHubTargetSchema,
    /** Cabeçalho derivado do JWT pela borda; nunca aceito no comando público. */
    institutionClaims: z.string().max(8192),
  })
  .readonly()
export type ProtectedHubTargetRequest = z.infer<typeof ProtectedHubTargetRequestSchema>

export const ProtectedHubTargetEvidenceSchema = z
  .strictObject({
    target: ProtectedHubTargetSchema,
    version: z.number().int().nonnegative(),
    threadId: IdentityUuidSchema,
    channelId: IdentityUuidSchema,
    spaceId: IdentityUuidSchema,
    spaceAudience: z.enum(['adult', 'kids']),
    owner: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('platform') }),
      z.strictObject({ kind: z.literal('institution'), institutionId: IdentityUuidSchema }),
    ]),
    author: HubSubjectSnapshotSchema,
    bodySha256: Sha256Schema,
    excerpt: z.string().max(1000),
  })
  .readonly()
export type ProtectedHubTargetEvidence = z.infer<typeof ProtectedHubTargetEvidenceSchema>

export const ProtectedHubTargetSourceSchema = z
  .strictObject({
    source: z.literal('hub-protected-report-target-v1'),
    request: ProtectedHubTargetRequestSchema,
    reporter: HubSubjectSnapshotSchema,
    evidence: ProtectedHubTargetEvidenceSchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .readonly()
export type ProtectedHubTargetSource = z.infer<typeof ProtectedHubTargetSourceSchema>

/** Só este recorte é durável: nenhum SID ou atestado de transporte é salvo. */
export const ProtectedHubStoredEvidenceSchema = z
  .strictObject({
    source: z.literal('hub-protected-report-target-v1'),
    reporter: HubSubjectSnapshotSchema,
    evidence: ProtectedHubTargetEvidenceSchema,
    observedAt: InstantSchema,
  })
  .readonly()
export type ProtectedHubStoredEvidence = z.infer<typeof ProtectedHubStoredEvidenceSchema>
