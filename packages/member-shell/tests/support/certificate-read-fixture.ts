import { LearningOwnReadReceiptSchema } from '@sistemazero/core/learning-identity'

/** Recibo sintético de transporte. A autoridade real é qualificada pelo probe Auth/Members. */
export function certificateReadReceipt(at = Date.now(), lifetime = 2000) {
  return LearningOwnReadReceiptSchema.parse({
    authority: {
      actor: {
        userId: '11111111-1111-4111-8111-111111111111',
        sessionId: '22222222-2222-4222-8222-222222222222',
      },
      subject: { kind: 'adult_account', accountId: '11111111-1111-4111-8111-111111111111' },
      sessionKind: 'regular',
      jwtExpiresAt: new Date(at + 3600000).toISOString(),
    },
    checkedAt: new Date(at).toISOString(),
    validUntil: new Date(at + lifetime).toISOString(),
  })
}
