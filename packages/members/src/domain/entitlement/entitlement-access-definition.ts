import { createHash } from 'node:crypto'
import { FINANCIAL_SOURCE_CAPTURE_LIMIT } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { z } from 'zod'
import { DomainError } from '../shared/errors'

export const ENTITLEMENT_ACCESS_INTERVAL_LIMIT = FINANCIAL_SOURCE_CAPTURE_LIMIT
export const ENTITLEMENT_ACCESS_DEFINITION_MAX_BYTES = 512 * 1024

export class EntitlementAccessUnavailableError extends DomainError {
  readonly code = 'ENTITLEMENT_ACCESS_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir este acesso.')
  }
}

const instant = z.iso
  .datetime({ offset: true })
  .max(40)
  .refine((value) => {
    const date = new Date(value),
      year = date.getUTCFullYear()
    return Number.isFinite(date.getTime()) && year >= 100 && year <= 9999
  })
  .transform((value) => new Date(value).toISOString())

const interval = z
  .strictObject({ startsAt: instant, endsAt: instant.nullable() })
  .refine((value) => value.endsAt === null || Date.parse(value.endsAt) > Date.parse(value.startsAt))

/** Shared periods are data, never an owner, a purchased contract or permission by themselves. */
export const EntitlementAccessDefinitionSchema = z
  .discriminatedUnion('status', [
    z.strictObject({
      version: z.literal(1),
      status: z.literal('resolved'),
      intervals: z.array(interval).max(ENTITLEMENT_ACCESS_INTERVAL_LIMIT),
    }),
    z.strictObject({
      version: z.literal(1),
      status: z.literal('review'),
      reason: z.string().regex(/^[a-z][a-z0-9-]{0,199}$/),
      intervals: z.tuple([]),
    }),
  ])
  .superRefine((definition, ctx) => {
    let previous: (typeof definition.intervals)[number] | undefined
    for (const [index, current] of definition.intervals.entries()) {
      if (
        previous &&
        (previous.endsAt === null || Date.parse(previous.endsAt) > Date.parse(current.startsAt))
      )
        ctx.addIssue({
          code: 'custom',
          path: ['intervals', index],
          message: 'Os períodos precisam estar ordenados e sem sobreposição.',
        })
      previous = current
    }
    if (
      new TextEncoder().encode(canonicalJson(definition)).byteLength >
      ENTITLEMENT_ACCESS_DEFINITION_MAX_BYTES
    )
      ctx.addIssue({ code: 'custom', message: 'A definição de acesso excede o limite.' })
  })

type ReadonlyDefinition<T> = T extends object
  ? { readonly [K in keyof T]: ReadonlyDefinition<T[K]> }
  : T
export type EntitlementAccessDefinition = ReadonlyDefinition<
  z.infer<typeof EntitlementAccessDefinitionSchema>
>

function freezeDefinition(
  value: z.infer<typeof EntitlementAccessDefinitionSchema>,
): EntitlementAccessDefinition {
  if (value.status === 'review')
    return Object.freeze({ ...value, intervals: Object.freeze([] as const) })
  return Object.freeze({
    ...value,
    intervals: Object.freeze(value.intervals.map((entry) => Object.freeze({ ...entry }))),
  })
}

export function captureEntitlementAccessDefinition(input: unknown) {
  // Do not traverse an unbounded history just to report that it is too long.
  if (
    input &&
    typeof input === 'object' &&
    'intervals' in input &&
    Array.isArray(input.intervals) &&
    input.intervals.length > ENTITLEMENT_ACCESS_INTERVAL_LIMIT
  )
    throw new EntitlementAccessUnavailableError()
  const parsed = EntitlementAccessDefinitionSchema.safeParse(input)
  if (!parsed.success) throw new EntitlementAccessUnavailableError()
  const definition = freezeDefinition(parsed.data),
    body = canonicalJson(definition),
    definitionHash = createHash('sha256')
      .update(canonicalJson(['members.entitlement-access-definition', 1, definition]))
      .digest('hex')
  return { definition, body, definitionHash }
}
