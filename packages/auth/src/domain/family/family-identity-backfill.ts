import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

export const FAMILY_IDENTITY_BACKFILL_POLICY = 'family-legacy-owner-preservation-v1'
export const FamilyIdentityBackfillCommandSchema = z.strictObject({
  runId: IdentityUuidSchema,
  selection: z.discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('all_existing') }),
    z
      .strictObject({
        kind: z.literal('profiles'),
        profileIds: z.array(IdentityUuidSchema).min(1).max(1_000),
      })
      .refine(
        (value) => new Set(value.profileIds).size === value.profileIds.length,
        'Perfil repetido na seleção.',
      ),
  ]),
})
export type FamilyIdentityBackfillCommand = z.infer<typeof FamilyIdentityBackfillCommandSchema>
export const FAMILY_IDENTITY_BACKFILL_ITEM_STATES = [
  'pending',
  'preserved',
  'already_canonical',
  'needs_review',
] as const
export type FamilyIdentityBackfillItemState = (typeof FAMILY_IDENTITY_BACKFILL_ITEM_STATES)[number]
export const FAMILY_IDENTITY_BACKFILL_REASONS = [
  'owner_unavailable',
  'owner_changed',
  'profile_missing',
  'family_conflict',
] as const
export type FamilyIdentityBackfillReason = (typeof FAMILY_IDENTITY_BACKFILL_REASONS)[number]
export type FamilyIdentityBackfillSummary = Readonly<{
  runId: string
  policyVersion: string
  state: 'running' | 'completed' | 'needs_review'
  capturedAt: string
  finishedAt: string | null
  cohortSha256: string
  cohortCount: number
  counts: Readonly<Record<FamilyIdentityBackfillItemState, number>>
}>
