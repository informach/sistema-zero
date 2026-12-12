import { z } from 'zod'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'

/** Correlação da leitura própria entre serviços; este recibo não substitui uma consulta atual ao Auth. */
export const LearningOwnReadAuthoritySchema = z
  .strictObject({
    actor: z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema }).readonly(),
    subject: z.discriminatedUnion('kind', [
      z.strictObject({ kind: z.literal('adult_account'), accountId: IdentityUuidSchema }),
      z.strictObject({ kind: z.literal('learner_profile'), profileId: IdentityUuidSchema }),
    ]),
    sessionKind: z.enum(['regular', 'study', 'regular_profile']),
    jwtExpiresAt: InstantSchema,
  })
  .superRefine((value, ctx) => {
    if (
      (value.subject.kind === 'learner_profile' && value.sessionKind === 'regular') ||
      (value.subject.kind === 'adult_account' &&
        (value.sessionKind !== 'regular' || value.subject.accountId !== value.actor.userId))
    )
      ctx.addIssue({ code: 'custom', message: 'Sujeito ou sessão própria divergentes.' })
  })
  .readonly()
export type LearningOwnReadAuthority = z.infer<typeof LearningOwnReadAuthoritySchema>

export const LearningOwnReadReceiptSchema = z
  .strictObject({
    authority: LearningOwnReadAuthoritySchema,
    checkedAt: InstantSchema,
    validUntil: InstantSchema,
  })
  .superRefine((value, ctx) => {
    const start = Date.parse(value.checkedAt),
      end = Date.parse(value.validUntil)
    if (end <= start || end > start + 2000 || end > Date.parse(value.authority.jwtExpiresAt))
      ctx.addIssue({ code: 'custom', message: 'A janela da leitura própria excede sua origem.' })
  })
  .readonly()
export type LearningOwnReadReceipt = z.infer<typeof LearningOwnReadReceiptSchema>
