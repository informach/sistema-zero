import type { BillingPeriod, SubscriptionCycleAccess } from '@sistemazero/core/billing'
import { saoPauloDayKey, saoPauloMidnight, saoPauloNextMidnight } from '@sistemazero/core/time'
import { z } from 'zod'
import { ValidationError } from '../shared/errors'

const identifier = z
  .string()
  .min(1)
  .max(200)
  .refine((value) => value.trim() === value)
const instant = z.iso.datetime({ precision: 3 })
const contextSchema = z.strictObject({
  subscriptionId: identifier,
  consumerId: identifier,
  provider: z.literal('EFI'),
  providerSubscriptionId: identifier,
  providerPlanId: identifier,
  intervalMonths: z.number().int().min(1).max(120),
})
const identitySchema = z.strictObject({
  chargeId: identifier,
  source: z.enum([
    'CREATE_RESPONSE',
    'PREPARE_RESPONSE',
    'CREATION_RECEIPT',
    'FIRST_CHARGE_PRICING',
  ]),
  reference: identifier,
  recordedAt: instant,
})
const calendarSchema = z.strictObject({
  policy: z.literal('EFI_CIVIL_SP_V1'),
  firstChargeCreatedAt: instant,
  anchorDay: z.string().regex(/^[1-9]\d{3}-\d{2}-\d{2}$/),
  observedAt: instant,
})
const originSchema = contextSchema.extend({
  version: z.literal(1),
  identity: identitySchema,
  calendar: calendarSchema.nullable(),
})

export type BillingOriginContext = z.infer<typeof contextSchema>
export type BillingOriginIdentity = z.infer<typeof identitySchema>
export type BillingOrigin = z.infer<typeof originSchema>

/** Strict projection from the same provider GET. No fallback identifiers or history ordering. */
export interface SubscriptionBillingSource {
  providerSubscriptionId: string
  providerPlanId: string
  intervalMonths: number
  charges: { chargeId: string; createdAt: string }[]
}

export function readBillingOrigin(
  raw: unknown,
  context: BillingOriginContext,
): BillingOrigin | null {
  if (raw === null || raw === undefined) return null
  const parsed = originSchema.safeParse(raw)
  if (!parsed.success) throw new ValidationError('Origem do calendário da assinatura inválida')
  const origin = parsed.data
  for (const key of Object.keys(contextSchema.shape)) {
    if (Reflect.get(origin, key) !== Reflect.get(context, key))
      throw new ValidationError('Origem do calendário pertence a outra assinatura')
  }
  const calendar = origin.calendar
  if (calendar) {
    const first = new Date(calendar.firstChargeCreatedAt)
    try {
      saoPauloMidnight(calendar.anchorDay)
      if (saoPauloDayKey(first) !== calendar.anchorDay || first > new Date(calendar.observedAt))
        throw new Error('Divergent calendar')
    } catch {
      throw new ValidationError('Âncora do calendário da assinatura inválida')
    }
  }
  return origin
}

export function billingOriginIdentity(
  context: BillingOriginContext,
  identity: BillingOriginIdentity,
): BillingOrigin {
  const parsed = originSchema.safeParse({ ...context, version: 1, identity, calendar: null })
  if (!parsed.success) throw new ValidationError('Identidade da primeira cobrança inválida')
  return parsed.data
}

function review(reason: 'PERIOD_UNAVAILABLE' | 'SOURCE_DIVERGENCE'): SubscriptionCycleAccess {
  return { version: 1, kind: 'REVIEW_REQUIRED', reason }
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** Each boundary comes from the ORIGINAL day; February clamping never changes its rule. */
function boundary(anchorDay: string, months: number): string {
  const year = Number(anchorDay.slice(0, 4))
  const month = Number(anchorDay.slice(5, 7))
  const day = Number(anchorDay.slice(8, 10))
  const target = year * 12 + month - 1 + months
  const targetYear = Math.floor(target / 12)
  const targetMonth = (target % 12) + 1
  if (targetYear < 1000 || targetYear > 9999) throw new RangeError('Unsupported calendar')
  const last = daysInMonth(targetYear, targetMonth)
  const targetDay = day === daysInMonth(year, month) ? last : Math.min(day, last)
  return `${targetYear}-${String(targetMonth).padStart(2, '0')}-${String(targetDay).padStart(2, '0')}`
}

export type VerifiedCycle = { chargeId: string; period: BillingPeriod }

export function conflictsWithVerifiedCycle(
  cycles: readonly VerifiedCycle[],
  chargeId: string | null,
  period: BillingPeriod,
): boolean {
  return cycles.some(
    (c) =>
      c.chargeId !== chargeId &&
      c.period.startsAt < period.endsAt &&
      c.period.endsAt > period.startsAt,
  )
}

function monthsSince(anchor: string, day: string) {
  return (
    (Number(day.slice(0, 4)) - Number(anchor.slice(0, 4))) * 12 +
    Number(day.slice(5, 7)) -
    Number(anchor.slice(5, 7))
  )
}

/** Money remains paid when calendar evidence is missing. This function never observes paidAt. */
export function resolveBillingCycle(input: {
  origin: BillingOrigin
  source: SubscriptionBillingSource | undefined
  providerPaymentId: string
  observedAt: Date
  /** Verified local receipts are calendar evidence only. They never authorize a debit. */
  requirePrecedingCycle?: boolean
  paidCycles?: readonly VerifiedCycle[]
}): { origin: BillingOrigin; access: SubscriptionCycleAccess } {
  const origin = readBillingOrigin(input.origin, input.origin)
  if (!origin) throw new ValidationError('Identidade da primeira cobrança ausente')
  const result = (access: SubscriptionCycleAccess) => ({ origin, access })
  const source = input.source
  if (!source || !Number.isFinite(input.observedAt.getTime()))
    return result(review('PERIOD_UNAVAILABLE'))
  if (
    source.providerSubscriptionId !== origin.providerSubscriptionId ||
    source.providerPlanId !== origin.providerPlanId ||
    source.intervalMonths !== origin.intervalMonths
  )
    return result(review('SOURCE_DIVERGENCE'))
  const firsts = source.charges.filter((charge) => charge.chargeId === origin.identity.chargeId)
  const currents = source.charges.filter((charge) => charge.chargeId === input.providerPaymentId)
  if (firsts.length > 1 || currents.length > 1) return result(review('SOURCE_DIVERGENCE'))
  const first = firsts[0]
  const current = currents[0]
  if (!current || (!first && !origin.calendar)) return result(review('PERIOD_UNAVAILABLE'))
  const currentCreated = new Date(current.createdAt)
  const firstCreated = first ? new Date(first.createdAt) : null
  if (
    !instant.safeParse(current.createdAt).success ||
    currentCreated > input.observedAt ||
    (first &&
      (!instant.safeParse(first.createdAt).success ||
        !firstCreated ||
        firstCreated > input.observedAt))
  )
    return result(review('PERIOD_UNAVAILABLE'))
  if (origin.calendar && first && first.createdAt !== origin.calendar.firstChargeCreatedAt)
    return result(review('SOURCE_DIVERGENCE'))
  if (!origin.calendar && firstCreated) {
    const calendar = {
      policy: 'EFI_CIVIL_SP_V1' as const,
      firstChargeCreatedAt: firstCreated.toISOString(),
      anchorDay: saoPauloDayKey(firstCreated),
      observedAt: input.observedAt.toISOString(),
    }
    try {
      readBillingOrigin({ ...origin, calendar }, origin)
    } catch {
      return result(review('PERIOD_UNAVAILABLE'))
    }
    origin.calendar = calendar
  }
  const calendar = origin.calendar
  if (!calendar) return result(review('PERIOD_UNAVAILABLE'))
  try {
    const currentDay = saoPauloDayKey(currentCreated)
    const anchor = calendar.anchorDay
    let months = monthsSince(anchor, currentDay)
    const early = currentDay !== boundary(anchor, months)
    if (early) {
      // Only one civil day early. The next midnight can fall in another month/year.
      if (origin.intervalMonths !== 1 || !input.paidCycles)
        return result(review('SOURCE_DIVERGENCE'))
      const tomorrow = saoPauloDayKey(saoPauloNextMidnight(currentCreated))
      months = monthsSince(anchor, tomorrow)
      if (months < 1 || boundary(anchor, months) !== tomorrow)
        return result(review('SOURCE_DIVERGENCE'))
      // A second charge on either date makes this advance ambiguous.
      for (const charge of source.charges) {
        if (charge.chargeId === current.chargeId) continue
        const day = saoPauloDayKey(new Date(charge.createdAt))
        if (day === currentDay || day === tomorrow) return result(review('SOURCE_DIVERGENCE'))
      }
    }
    if (
      months < 0 ||
      months % origin.intervalMonths !== 0 ||
      (input.providerPaymentId === origin.identity.chargeId) !== (months === 0)
    )
      return result(review('SOURCE_DIVERGENCE'))
    const start = saoPauloMidnight(boundary(anchor, months))
    const end = saoPauloMidnight(boundary(anchor, months + origin.intervalMonths))
    if (end <= start) return result(review('PERIOD_UNAVAILABLE'))
    const period = { startsAt: start.toISOString(), endsAt: end.toISOString() }
    const cycles = input.paidCycles ?? []
    if (conflictsWithVerifiedCycle(cycles, current.chargeId, period))
      return result(review('SOURCE_DIVERGENCE'))
    if (early || input.requirePrecedingCycle) {
      if (months < 1 || origin.intervalMonths !== 1) return result(review('SOURCE_DIVERGENCE'))
      const previousStart = saoPauloMidnight(boundary(anchor, months - 1)).toISOString()
      const preceding = cycles.filter(
        (c) => c.chargeId !== current.chargeId && c.period.endsAt === period.startsAt,
      )
      if (
        preceding.length !== 1 ||
        preceding[0]?.period.startsAt !== previousStart ||
        (months === 1 && preceding[0].chargeId !== origin.identity.chargeId)
      )
        return result(review('SOURCE_DIVERGENCE'))
    }
    return result({
      version: 1,
      kind: 'VERIFIED_PERIOD',
      period,
    })
  } catch {
    return result(review('PERIOD_UNAVAILABLE'))
  }
}
