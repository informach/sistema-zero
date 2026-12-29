import { z } from 'zod'
import { addUtcCalendarMonths } from '../time/calendar-months'
import type { MultiplayerErrorCode } from './errors'
import { MULTIPLAYER_LIMITS_V1 } from './limits'
import { type PublicationBinding, PublicationBindingSchema } from './publication-binding'
import { parseMultiplayerManifest } from './schemas'
import type { MultiplayerManifest } from './types'

export const HOSTING_POLICY_VERSION = 7 as const
const instant = z.iso
  .datetime({ offset: true })
  .refine((value) => {
    const date = new Date(value)
    return Number.isFinite(date.getTime()) && date.getUTCFullYear() >= 100
  })
  .transform((value) => new Date(value).toISOString())
const version = z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
export const RightsIntervalSchema = z
  .strictObject({
    startsAt: instant,
    endsAt: instant.nullable(),
    sourceId: z.string().min(1).max(256),
    sourceVersion: version,
    benefits: z.strictObject({ singlePlayer: z.boolean(), multiplayer: z.boolean() }),
  })
  .refine(
    (value) => value.endsAt === null || Date.parse(value.endsAt) > Date.parse(value.startsAt),
    { message: 'O fim do intervalo deve ser posterior ao início.' },
  )
export type RightsInterval = z.infer<typeof RightsIntervalSchema>
export interface HostingPolicyInput {
  now: string
  binding: PublicationBinding
  manifest: MultiplayerManifest | null
  intervals: readonly RightsInterval[]
  policyVersion: number
  rightsEpoch: number
  /** Trusted, separately approved absolute transition date. Never inferred from missing data. */
  legacyGraceEnd: string | null
}
export interface ExecutionDecision<Binding = PublicationBinding> {
  allowed: boolean
  mode: 'individual' | 'multiplayer'
  reason: MultiplayerErrorCode | null
  effectiveEnd: string | null
  singlePlayerEnd: string | null
  policyVersion: number
  rightsEpoch: number
  recheckAt: string
  binding: Binding
}

export function addCalendarMonths(utc: string, months: number): string {
  const value = new Date(instant.parse(utc))
  if (!Number.isSafeInteger(months) || months < 0 || months > 1200)
    throw new RangeError('Quantidade de meses fora do contrato de hospedagem.')
  // Share the platform's purchased-access calendar, including UTC and end-of-month clamping.
  const result = addUtcCalendarMonths(value, months)
  if (!Number.isFinite(result.getTime()) || result.getUTCFullYear() > 9999)
    throw new RangeError('Data fora do calendário de hospedagem.')
  return result.toISOString()
}

/** Merge only identical provenance and benefits. Coverage across sources is resolved separately. */
export function mergeRightsIntervals(
  intervals: readonly RightsInterval[],
): readonly RightsInterval[] {
  if (intervals.length > 4096) throw new RangeError('Intervalos acima do limite da política.')
  const groups = new Map<string, RightsInterval[]>()
  for (const input of intervals) {
    const interval = RightsIntervalSchema.parse(input)
    const key = JSON.stringify([
      interval.sourceId,
      interval.sourceVersion,
      interval.benefits.singlePlayer,
      interval.benefits.multiplayer,
    ])
    const group = groups.get(key) ?? []
    group.push(interval)
    groups.set(key, group)
  }
  const merged: RightsInterval[] = []
  for (const group of groups.values()) {
    group.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
    let previous: RightsInterval | undefined
    for (const next of group) {
      if (previous && end(previous.endsAt) >= Date.parse(next.startsAt)) {
        previous.endsAt = isoEnd(Math.max(end(previous.endsAt), end(next.endsAt)))
      } else {
        previous = { ...next, benefits: { ...next.benefits } }
        merged.push(previous)
      }
    }
  }
  return merged.sort((a, b) => {
    const aKey = JSON.stringify([
        a.sourceId,
        a.sourceVersion,
        a.benefits.singlePlayer,
        a.benefits.multiplayer,
        a.endsAt,
      ]),
      bKey = JSON.stringify([
        b.sourceId,
        b.sourceVersion,
        b.benefits.singlePlayer,
        b.benefits.multiplayer,
        b.endsAt,
      ])
    return (
      Date.parse(a.startsAt) - Date.parse(b.startsAt) || (aKey < bKey ? -1 : aKey > bKey ? 1 : 0)
    )
  })
}
const end = (value: string | null) =>
  value === null ? Number.POSITIVE_INFINITY : Date.parse(value)
const isoEnd = (value: number) =>
  value === Number.POSITIVE_INFINITY ? null : new Date(value).toISOString()
type Window = { start: number; end: number }
function coverage(windows: Window[]): Window[] {
  windows.sort((a, b) => a.start - b.start || a.end - b.end)
  const result: Window[] = []
  for (const next of windows) {
    const previous = result.at(-1)
    if (previous && next.start <= previous.end) previous.end = Math.max(previous.end, next.end)
    else result.push({ ...next })
  }
  return result
}
function at(windows: Window[], now: number) {
  const current = windows.find((window) => window.start <= now && now < window.end)
  const past = windows.filter((window) => window.end <= now).at(-1)
  return { current, past }
}

/** Package-internal arithmetic after binding validation. Does not resolve identity or sources. */
export function resolveTemporalHostingRights<Binding>(
  input: Omit<HostingPolicyInput, 'manifest' | 'binding'>,
  binding: Binding,
): {
  individual: ExecutionDecision<Binding>
  multiplayer: ExecutionDecision<Binding>
} {
  const nowIso = instant.parse(input.now),
    now = Date.parse(nowIso),
    policyVersion = version.parse(input.policyVersion),
    rightsEpoch = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).parse(input.rightsEpoch),
    intervals = mergeRightsIntervals(input.intervals)
  const rawSingle = coverage(
    intervals
      .filter((i) => i.benefits.singlePlayer)
      .map((i) => ({ start: Date.parse(i.startsAt), end: end(i.endsAt) })),
  )
  const single = coverage(
    rawSingle.map((window) => ({
      start: window.start,
      end: Number.isFinite(window.end)
        ? Date.parse(addCalendarMonths(new Date(window.end).toISOString(), 12))
        : window.end,
    })),
  )
  if (input.legacyGraceEnd !== null) {
    const legacyEnd = Date.parse(instant.parse(input.legacyGraceEnd))
    single.push({ start: Number.NEGATIVE_INFINITY, end: legacyEnd })
  }
  const singleWindows = coverage(single),
    singleState = at(singleWindows, now),
    multiplayer = coverage(
      intervals
        .filter((i) => i.benefits.multiplayer)
        .map((i) => ({ start: Date.parse(i.startsAt), end: end(i.endsAt) })),
    )
  const boundaries = [...singleWindows, ...multiplayer]
    .flatMap((window) => [window.start, window.end])
    .filter((time) => time > now && Number.isFinite(time))
  const recheckAt = new Date(
    Math.min(now + MULTIPLAYER_LIMITS_V1.rightsLeaseMs, ...boundaries),
  ).toISOString()
  function decision(mode: 'individual' | 'multiplayer'): ExecutionDecision<Binding> {
    const state = at(mode === 'individual' ? singleWindows : multiplayer, now)
    let reason: MultiplayerErrorCode | null = state.current
      ? null
      : state.past
        ? 'ACCESS_ENDED'
        : 'HOSTING_UNAVAILABLE'
    if (policyVersion !== HOSTING_POLICY_VERSION) reason = 'PROTOCOL_MISMATCH'
    return {
      allowed: reason === null,
      mode,
      reason,
      effectiveEnd: state.current || state.past ? isoEnd((state.current ?? state.past)!.end) : null,
      singlePlayerEnd:
        singleState.current || singleState.past
          ? isoEnd((singleState.current ?? singleState.past)!.end)
          : null,
      policyVersion,
      rightsEpoch,
      recheckAt,
      binding,
    }
  }
  return { individual: decision('individual'), multiplayer: decision('multiplayer') }
}

/** Financial hosting only, with historical identity unchanged. Admission is a separate policy. */
export function resolveHostingRights(input: Omit<HostingPolicyInput, 'manifest'>): {
  individual: ExecutionDecision
  multiplayer: ExecutionDecision
} {
  return resolveTemporalHostingRights(input, PublicationBindingSchema.parse(input.binding))
}

export function resolveHostingPolicy(input: HostingPolicyInput): ExecutionDecision {
  const decisions = resolveHostingRights(input)
  const decision = input.manifest === null ? decisions.individual : decisions.multiplayer
  if (input.manifest !== null && !parseMultiplayerManifest(input.manifest).ok)
    return { ...decision, allowed: false, reason: 'PROTOCOL_MISMATCH' }
  return decision
}
