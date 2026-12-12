import { z } from 'zod'
import { InstantSchema, Sha256Schema } from '../contracts'
import {
  LearningDeliveryActorSchema,
  LearningStorageIdentitySchema,
  learningDeliverySubject,
} from '../learning-identity'

export const FreeToolSchema = z.enum(['studio', 'pinta', 'molda', 'pensa'])
export const FreeToolSelectionSchema = z
  .strictObject({
    resource: z.strictObject({ kind: z.literal('free_tool'), tool: FreeToolSchema }).readonly(),
    operation: z.enum([
      'inspect',
      'reserve',
      'read_own',
      'export_own',
      'remove_own',
      'confirm_accepted',
    ]),
    catalogAudience: z.enum(['kids', 'adult']),
  })
  .readonly()
export type FreeToolSelection = z.infer<typeof FreeToolSelectionSchema>
export const FreeToolAccessRequestSchema = z
  .strictObject({
    purpose: z.literal('free_tool_access_v1'),
    actor: LearningDeliveryActorSchema,
    selection: FreeToolSelectionSchema,
  })
  .superRefine((request, ctx) => {
    if (request.actor.kind === 'learner_profile' && request.selection.catalogAudience !== 'kids')
      ctx.addIssue({ code: 'custom', message: 'A ferramenta não corresponde ao sujeito.' })
  })
  .readonly()
export type FreeToolAccessRequest = z.infer<typeof FreeToolAccessRequestSchema>

/** Capacidade do editor; não afirma posse de uma obra específica ou liberação de linguagem/IA. */
const view = {
  tool: FreeToolSchema,
  catalogAudience: z.enum(['kids', 'adult']),
  canReadOwn: z.literal(true),
  canExportOwn: z.literal(true),
}
export const FreeToolAccessViewSchema = z
  .union([
    z
      .strictObject({
        ...view,
        mode: z.literal('editor'),
        canReserve: z.boolean(),
        blockedBy: z.enum(['license', 'journey', 'daily_limit']).nullable(),
      })
      .refine((view) => view.canReserve === (view.blockedBy === null)),
    z.strictObject({
      ...view,
      mode: z.literal('own_library'),
      canReserve: z.null(),
      blockedBy: z.null(),
    }),
  ])
  .readonly()
export type FreeToolAccessView = z.infer<typeof FreeToolAccessViewSchema>

/** Correlação privada de consulta, sem licença reutilizável ou autorização durável de upload/job. */
export const FreeToolAccessReadReceiptSchema = z
  .strictObject({
    purpose: z.literal('free_tool_access_read_v1'),
    request: FreeToolAccessRequestSchema,
    identity: LearningStorageIdentitySchema,
    generationCreatedAt: z.iso.datetime({ precision: 6 }),
    observationHash: Sha256Schema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((receipt, ctx) => {
    const actor = receipt.request.actor,
      identity = receipt.identity,
      subject = learningDeliverySubject(actor),
      start = Date.parse(receipt.checkedAt),
      end = Date.parse(receipt.validUntil)
    if (
      end <= start ||
      end > start + 2000 ||
      end > Date.parse(actor.sessionExpiresAt) ||
      (subject.kind === 'learner_profile'
        ? identity.kind !== 'learner_profile' || subject.profileId !== identity.profileId
        : identity.kind !== 'adult_account' || subject.accountId !== identity.accountId)
    )
      ctx.addIssue({ code: 'custom', message: 'Identidade ou janela da ferramenta divergentes.' })
  })
  .readonly()
export type FreeToolAccessReadReceipt = z.infer<typeof FreeToolAccessReadReceiptSchema>
