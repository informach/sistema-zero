import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

/** Presença de vínculo, não licença nem permissão de cobrança (conferidas pelo checkout). */
export const FamilySubscribeSetupViewSchema = z.strictObject({
  state: z.enum(['absent', 'present', 'attention']),
})
export type FamilySubscribeSetupView = z.infer<typeof FamilySubscribeSetupViewSchema>
export const FamilySubscribeSetupRequestSchema = z.strictObject({ requestId: IdentityUuidSchema })
export const FamilySubscribeSetupReceiptSchema = z.strictObject({
  state: z.literal('present'),
  requestId: IdentityUuidSchema,
})
