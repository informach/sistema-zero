import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import type { SubscriptionOriginReader } from '../../../domain/ports/subscription-origin-reader.port'
import type { Database } from './db'
import { idempotencyKeys, payments } from './schema'

const receiptSchema = z.object({
  id: z.uuid(),
  consumerId: z.string().min(1),
  providerSubscriptionId: z.string().min(1),
  firstPayment: z.object({ id: z.uuid() }),
})

export class DrizzleSubscriptionOriginReader implements SubscriptionOriginReader {
  constructor(private readonly db: Database) {}

  async findFirstCharge(input: Parameters<SubscriptionOriginReader['findFirstCharge']>[0]) {
    if (input.provider !== 'EFI') return null
    const [receipt] = await this.db
      .select({ body: idempotencyKeys.responseBody, status: idempotencyKeys.responseStatus })
      .from(idempotencyKeys)
      .where(
        and(
          eq(idempotencyKeys.consumerId, input.consumerId),
          eq(idempotencyKeys.key, input.idempotencyKey),
          eq(idempotencyKeys.state, 'COMPLETED'),
        ),
      )
      .limit(1)
    if (!receipt?.status || receipt.status < 200 || receipt.status >= 300) return null
    const parsed = receiptSchema.safeParse(receipt.body)
    if (!parsed.success) return null
    const body = parsed.data
    if (
      body.id !== input.subscriptionId ||
      body.consumerId !== input.consumerId ||
      body.providerSubscriptionId !== input.providerSubscriptionId
    )
      return null
    const [payment] = await this.db
      .select({ id: payments.id, chargeId: payments.providerPaymentId })
      .from(payments)
      .where(
        and(
          eq(payments.id, body.firstPayment.id),
          eq(payments.consumerId, input.consumerId),
          eq(payments.subscriptionId, input.subscriptionId),
          eq(payments.provider, input.provider),
          eq(payments.method, 'CREDIT_CARD'),
        ),
      )
      .limit(1)
    if (!payment?.chargeId) return null
    return {
      chargeId: payment.chargeId,
      source: 'CREATION_RECEIPT' as const,
      reference: payment.id,
    }
  }
}
