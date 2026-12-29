import { z } from 'zod'

const id = z
  .union([z.number().int().positive().safe(), z.string().regex(/^[1-9]\d{0,19}$/)])
  .transform(String)
const charge = z
  .object({ charge_id: id.optional(), id: id.optional(), status: z.string().optional() })
  .transform((value, context) => {
    const chargeId = value.charge_id ?? value.id
    if (!chargeId || (value.charge_id && value.id && value.charge_id !== value.id)) {
      context.addIssue({ code: 'custom', message: 'Identidade da cobrança ausente ou divergente' })
      return z.NEVER
    }
    return { chargeId, status: value.status }
  })
const response = z.object({
  data: z.object({
    charge_id: id.optional(),
    status: z.string().optional(),
    charge: charge.optional(),
    charges: z.array(charge).optional(),
  }),
})

/** Creation facts only: never choose the first element of an ambiguous charge list. */
export function parseFirstSubscriptionCharge(
  raw: unknown,
): { chargeId: string; status?: string } | undefined {
  const parsed = response.safeParse(raw)
  if (!parsed.success) return undefined
  const data = parsed.data.data
  if (data.charges && data.charges.length !== 1) return undefined
  const candidates = [
    data.charge,
    data.charges?.[0],
    ...(data.charge_id ? [{ chargeId: data.charge_id, status: data.status }] : []),
  ].filter((candidate) => candidate !== undefined)
  const first = candidates[0]
  if (!first || candidates.some((candidate) => candidate.chargeId !== first.chargeId))
    return undefined
  const statuses = new Set(
    candidates.map((candidate) => candidate.status).filter((status) => status !== undefined),
  )
  if (statuses.size > 1) return undefined
  return { chargeId: first.chargeId, status: [...statuses][0] }
}
