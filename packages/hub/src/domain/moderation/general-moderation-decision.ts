import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { HubSubjectSnapshotSchema } from '../identity/hub-general-context'

const common = {
  subject: HubSubjectSnapshotSchema,
  contentId: IdentityUuidSchema,
  channelId: IdentityUuidSchema,
  transitionId: IdentityUuidSchema,
}
/** Aceite durável, não sessão de aluno nem autorização de um job sem ledger. */
export const GeneralModerationEffectSchema = z
  .discriminatedUnion('kind', [
    z.strictObject({
      ...common,
      kind: z.literal('community_contribution'),
      contribution: z.enum(['thread', 'comment']),
    }),
    z.strictObject({ ...common, kind: z.literal('mural_comment') }),
    z.strictObject({
      ...common,
      kind: z.literal('mural_moderation_message'),
      reason: z.string().min(1).max(1000),
      title: z.string(),
      moderatorName: z.string().nullable(),
    }),
  ])
  .readonly()
export type GeneralModerationEffect = z.infer<typeof GeneralModerationEffectSchema>
export const GeneralModerationResultSchema = z
  .strictObject({
    legacyState: z.enum(['known', 'classification_pending']),
    operationId: IdentityUuidSchema,
    targetType: z.enum(['thread', 'comment']),
    targetId: IdentityUuidSchema,
    status: z.enum(['pending', 'visible', 'hidden', 'deleted', 'rejected']),
    version: z.number().int().nonnegative(),
  })
  .readonly()
export type GeneralModerationResult = z.infer<typeof GeneralModerationResultSchema>

export const GeneralModerationCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    targetType: z.enum(['thread', 'comment']),
    targetId: IdentityUuidSchema,
    expectedVersion: z.number().int().nonnegative(),
    action: z.enum([
      'approve',
      'reject',
      'hide',
      'delete',
      'pin',
      'unpin',
      'lock',
      'unlock',
      'appeal_accept',
      'appeal_deny',
    ]),
    reason: z.string().trim().max(1000).nullable(),
    moderatorName: z.string().max(200).nullable(),
    appealId: IdentityUuidSchema.nullable(),
    expectedChannelId: IdentityUuidSchema,
  })
  .readonly()
export type GeneralModerationCommand = z.infer<typeof GeneralModerationCommandSchema>

export const GeneralReportDecisionCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    reportId: IdentityUuidSchema,
    action: z.enum(['resolve', 'dismiss']),
  })
  .readonly()
export type GeneralReportDecisionCommand = z.infer<typeof GeneralReportDecisionCommandSchema>
export const GeneralReportDecisionResultSchema = z
  .strictObject({
    kind: z.literal('report'),
    operationId: IdentityUuidSchema,
    reportId: IdentityUuidSchema,
    status: z.enum(['resolved', 'dismissed']),
  })
  .readonly()
export type GeneralReportDecisionResult = z.infer<typeof GeneralReportDecisionResultSchema>
export const GeneralRestrictionCommandSchema = z
  .strictObject({
    operationId: IdentityUuidSchema,
    action: z.enum(['apply', 'remove']),
    restriction: z.enum(['mute', 'ban']),
    subject: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }),
      z.strictObject({ kind: z.literal('learner_profile'), profileId: IdentityUuidSchema }),
    ]),
    spaceId: IdentityUuidSchema,
    channelId: IdentityUuidSchema.nullable(),
    expiresAt: z.iso.datetime().nullable(),
    reason: z.string().trim().max(1000).nullable(),
  })
  .readonly()
export type GeneralRestrictionCommand = z.infer<typeof GeneralRestrictionCommandSchema>
const restrictionView = z.strictObject({
  subject: GeneralRestrictionCommandSchema.unwrap().shape.subject,
  id: IdentityUuidSchema,
  userId: IdentityUuidSchema,
  spaceId: IdentityUuidSchema,
  channelId: IdentityUuidSchema.nullable(),
  kind: z.enum(['mute', 'ban']),
  expiresAt: z.iso.datetime().nullable(),
  reason: z.string().nullable(),
  createdBy: IdentityUuidSchema,
  createdAt: z.iso.datetime(),
})
export const GeneralRestrictionResultSchema = z
  .strictObject({
    kind: z.literal('restriction'),
    operationId: IdentityUuidSchema,
    status: z.enum(['applied', 'removed']),
    restriction: restrictionView.nullable(),
  })
  .readonly()
export type GeneralRestrictionResult = z.infer<typeof GeneralRestrictionResultSchema>
export type GeneralModerationReceipt =
  | GeneralModerationResult
  | GeneralReportDecisionResult
  | GeneralRestrictionResult

/** A intenção do chamador é estável; versão/canal são fatos conferidos pelo servidor na aceitação. */
export const GeneralModerationIntentSchema = GeneralModerationCommandSchema.unwrap()
  .omit({ expectedVersion: true, expectedChannelId: true, moderatorName: true })
  .readonly()
export type GeneralModerationIntent = z.infer<typeof GeneralModerationIntentSchema>
export function generalModerationIntent(
  command: GeneralModerationCommand,
): GeneralModerationIntent {
  const {
    expectedVersion: _version,
    expectedChannelId: _channel,
    moderatorName: _name,
    ...intent
  } = command
  return GeneralModerationIntentSchema.parse(intent)
}
