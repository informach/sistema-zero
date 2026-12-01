import { z } from 'zod'
import type { RefundObservation } from '../../../domain/ports/payment-gateway.port'

const integer = z.union([
  z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
  z.string().regex(/^\d+$/),
])
const cardObservation = z.object({
  data: z.object({
    charge_id: integer,
    total: integer,
    status: z
      .string()
      .min(1)
      .max(40)
      .regex(/^[a-z_]+$/),
  }),
})

/** Operational status only. total is the original charge, never proof of cash returned. */
export function readCardRefundObservation(value: unknown): RefundObservation {
  const parsed = cardObservation.parse(value).data
  return {
    providerRefundId: String(parsed.charge_id),
    amountInCents: BigInt(parsed.total),
    status: parsed.status.toUpperCase(),
  }
}
