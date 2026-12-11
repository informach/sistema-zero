import { z } from 'zod'
import { AuthorityWindowSchema, InstantSchema, Sha256Schema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import {
  PROFILE_MERGE_PEERS,
  PROFILE_MERGE_STEP_STATES,
  PROFILE_MERGE_STEPS,
  ProfileMergeCountsSchema,
  ProfileMergeOriginSchema,
  ProfileMergePeerSchema,
  ProfileMergeProfileRefSchema,
  ProfileMergeStateSchema,
  ProfileMergeStepSchema,
  type ProfileMergeView,
} from './contracts'

export const PROFILE_MERGE_STAFF_CASE_POLICY = 'profile_merge_staff_revert_v1'
export const PROFILE_MERGE_STAFF_CASE_TTL_MS = 15 * 60_000
export const ProfileMergeStaffReasonSchema = z.enum(['dispute', 'recovery'])
const note = z.string().trim().min(10).max(2000)

/** O corpo declara a finalidade; operador e sessão são sempre resolvidos no servidor. */
export const PrepareProfileMergeStaffCaseSchema = z.strictObject({
  requestId: IdentityUuidSchema,
  reason: ProfileMergeStaffReasonSchema,
  note,
})
export type PrepareProfileMergeStaffCase = z.infer<typeof PrepareProfileMergeStaffCaseSchema>
export const ConfirmProfileMergeStaffCaseSchema = z.strictObject({
  caseId: IdentityUuidSchema,
  nonce: IdentityUuidSchema,
  inspectionHash: Sha256Schema,
  acknowledged: z.literal(true),
})
export type ConfirmProfileMergeStaffCase = z.infer<typeof ConfirmProfileMergeStaffCaseSchema>

/** Resumo privado da conferência: não duplica cada item/recibo do inventário histórico. */
export const ProfileMergeStaffSummarySchema = z
  .strictObject({
    runId: IdentityUuidSchema,
    origin: ProfileMergeOriginSchema,
    state: ProfileMergeStateSchema,
    source: ProfileMergeProfileRefSchema,
    target: ProfileMergeProfileRefSchema,
    institutionName: z.string().trim().max(160).nullable(),
    inventory: z
      .array(
        z.strictObject({
          peer: ProfileMergePeerSchema,
          moves: ProfileMergeCountsSchema,
          kept: ProfileMergeCountsSchema,
        }),
      )
      .length(PROFILE_MERGE_PEERS.length)
      .refine((rows) => new Set(rows.map((row) => row.peer)).size === rows.length),
    steps: z
      .array(
        z.strictObject({
          step: ProfileMergeStepSchema,
          state: z.enum(PROFILE_MERGE_STEP_STATES),
        }),
      )
      .length(PROFILE_MERGE_STEPS.length)
      .refine((rows) => new Set(rows.map((row) => row.step)).size === rows.length),
    createdAt: InstantSchema,
    consentedAt: InstantSchema.nullable(),
    finishedAt: InstantSchema.nullable(),
  })
  .refine((view) => view.source.profileId !== view.target.profileId)
export type ProfileMergeStaffSummary = z.infer<typeof ProfileMergeStaffSummarySchema>

export function profileMergeStaffSummary(view: ProfileMergeView): ProfileMergeStaffSummary {
  const { preview, consent: _consent, reason: _reason, ...summary } = view
  return ProfileMergeStaffSummarySchema.parse({
    ...summary,
    inventory: preview?.peers.map(({ peer, moves, kept }) => ({ peer, moves, kept })),
  })
}

export const ProfileMergeStaffCaseViewSchema = z
  .strictObject({
    policy: z.literal(PROFILE_MERGE_STAFF_CASE_POLICY),
    caseId: IdentityUuidSchema,
    requestId: IdentityUuidSchema,
    operator: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }),
    state: z.enum(['prepared', 'confirmed']),
    reason: ProfileMergeStaffReasonSchema,
    note,
    reviewed: ProfileMergeStaffSummarySchema,
    current: ProfileMergeStaffSummarySchema,
    nonce: IdentityUuidSchema,
    inspectionHash: Sha256Schema,
    preparedAt: InstantSchema,
    expiresAt: InstantSchema,
    confirmedAt: InstantSchema.nullable(),
    /** A validade do caso não substitui a janela factual de cada leitura/comando. */
    window: AuthorityWindowSchema,
  })
  .superRefine((view, ctx) => {
    const prepared = Date.parse(view.preparedAt),
      expires = Date.parse(view.expiresAt)
    if (
      expires <= prepared ||
      expires > prepared + PROFILE_MERGE_STAFF_CASE_TTL_MS ||
      prepared >= Date.parse(view.window.validUntil) ||
      !['done', 'failed'].includes(view.reviewed.state) ||
      view.reviewed.runId !== view.current.runId ||
      view.reviewed.source.profileId !== view.current.source.profileId ||
      view.reviewed.target.profileId !== view.current.target.profileId ||
      (view.state === 'prepared' && view.confirmedAt !== null) ||
      (view.state === 'confirmed' &&
        (view.confirmedAt === null ||
          Date.parse(view.confirmedAt) < prepared ||
          Date.parse(view.confirmedAt) >= expires ||
          Date.parse(view.confirmedAt) >= Date.parse(view.window.validUntil)))
    )
      ctx.addIssue({
        code: 'custom',
        message: 'Caso, perfis ou janela da conferência incompatíveis.',
      })
  })
  .readonly()
export type ProfileMergeStaffCaseView = z.infer<typeof ProfileMergeStaffCaseViewSchema>
