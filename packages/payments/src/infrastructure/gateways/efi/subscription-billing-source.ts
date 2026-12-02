import { z } from 'zod'
import type { ProviderSubscriptionConfiguration } from '../../../domain/ports/payment-gateway.port'
import type { SubscriptionBillingSource } from '../../../domain/subscription/billing-origin'
import { mapSubscriptionStatus, parseProviderDate } from './efi-cobrancas.mapper'

const providerId = z
  .union([z.string().regex(/^[1-9]\d{0,19}$/), z.number().int().positive().safe()])
  .transform(String)
const createdAt = z
  .string()
  .regex(/^[1-9]\d{3}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})?)?$/)
const planSchema = z.object({ plan_id: providerId, interval: z.number().int().min(1).max(120) })
const responseSchema = z.object({
  data: z.object({
    subscription_id: providerId,
    plan: planSchema,
    history: z.array(z.object({ charge_id: providerId, created_at: createdAt })).max(100_000),
  }),
})
const civilDate = z.iso.date()
const timestamp = z.iso.datetime({ offset: true, local: true })

const configurationSchema = z.object({
  data: z.object({
    subscription_id: providerId,
    plan: planSchema,
    status: z.enum([
      'active',
      'new',
      'created',
      'waiting',
      'canceled',
      'cancelled',
      'expired',
      'finished',
      'ended',
    ]),
    value: z.unknown().optional(),
  }),
})
const amountSchema = z.number().int().positive().safe()

export function parseSubscriptionConfiguration(
  raw: unknown,
): ProviderSubscriptionConfiguration | undefined {
  const parsed = configurationSchema.safeParse(raw)
  if (!parsed.success) return undefined
  const data = parsed.data.data
  const amount = amountSchema.safeParse(data.value)
  return {
    providerSubscriptionId: data.subscription_id,
    providerPlanId: data.plan.plan_id,
    intervalMonths: data.plan.interval,
    status: mapSubscriptionStatus(data.status),
    ...(amount.success ? { amountInCents: BigInt(amount.data) } : {}),
  }
}

/** Optional evidence only. A malformed calendar never hides a real paid charge. */
export function parseSubscriptionBillingSource(
  raw: unknown,
): SubscriptionBillingSource | undefined {
  const parsed = responseSchema.safeParse(raw)
  if (!parsed.success) return undefined
  const data = parsed.data.data
  const charges: SubscriptionBillingSource['charges'] = []
  const seen = new Set<string>()
  for (const charge of data.history) {
    if (seen.has(charge.charge_id)) return undefined
    seen.add(charge.charge_id)
    const iso = charge.created_at.replace(' ', 'T')
    if (
      !civilDate.safeParse(iso.slice(0, 10)).success ||
      (iso.length > 10 && !timestamp.safeParse(iso).success)
    )
      return undefined
    // The tolerant parser's civil regex has whole seconds. Never let a naive
    // fractional timestamp fall through to Date's machine-local timezone.
    const naive = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,3}))?$/.exec(iso)
    const date = parseProviderDate(iso.length === 10 ? `${iso} 00:00:00` : (naive?.[1] ?? iso))
    if (!date) return undefined
    if (naive?.[2]) date.setUTCMilliseconds(Number(naive[2].padEnd(3, '0')))
    charges.push({ chargeId: charge.charge_id, createdAt: date.toISOString() })
  }
  return {
    providerSubscriptionId: data.subscription_id,
    providerPlanId: data.plan.plan_id,
    intervalMonths: data.plan.interval,
    charges,
  }
}
