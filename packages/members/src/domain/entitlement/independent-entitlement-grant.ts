import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { EntitlementState } from './entitlement.aggregate'
import { EntitlementAccessUnavailableError } from './entitlement-access-definition'
import { ACCESS_TYPES } from './fulfillment'

const boundedDate = z
    .date()
    .refine((date) => date.getUTCFullYear() >= 100 && date.getUTCFullYear() <= 9999),
  instant = z.iso
    .datetime({ offset: true })
    .max(40)
    .refine((value) => boundedDate.safeParse(new Date(value)).success)
    .transform((value) => new Date(value).toISOString()),
  hash = z.string().regex(/^[a-f0-9]{64}$/),
  text = z.string().min(1).max(4096)

/** Private application context supplied after actual Admin or S2S authentication. Parsing this
 * structure does not authenticate a caller. It is never accepted in a grant HTTP body. */
const originSchema = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('admin'), actorId: IdentityUuidSchema }),
  z.strictObject({ kind: z.literal('internal-command'), deliveryId: z.string().min(1).max(200) }),
])
export type IndependentEntitlementGrantOrigin = z.infer<typeof originSchema>

export function captureIndependentEntitlementGrantOrigin(
  raw: unknown,
): IndependentEntitlementGrantOrigin {
  const result = originSchema.safeParse(raw)
  if (!result.success) throw new EntitlementAccessUnavailableError()
  return Object.freeze(result.data)
}

const originalSchema = z
  .strictObject({
    id: IdentityUuidSchema,
    version: z.literal(0),
    userId: IdentityUuidSchema,
    productId: IdentityUuidSchema,
    productKind: z.string().min(1).max(200),
    accessType: z.enum(ACCESS_TYPES),
    courseRef: text.nullable(),
    offerId: IdentityUuidSchema.nullable(),
    sourceKind: z.literal('manual'),
    sourceId: text,
    subscriptionId: z.null(),
    status: z.literal('active'),
    grantedAt: instant,
    expiresAt: instant.nullable(),
    revokedAt: z.null(),
    idempotencyKey: text,
    createdAt: instant,
    updatedAt: instant,
    snapshotHash: hash,
  })
  .superRefine((value, ctx) => {
    if (value.createdAt !== value.grantedAt || value.updatedAt !== value.grantedAt)
      ctx.addIssue({ code: 'custom', message: 'A concessão original já foi alterada.' })
  })

const recordSchema = z
  .strictObject({
    version: z.literal(1),
    original: originalSchema,
    origin: originSchema,
    recordedAt: instant,
  })
  .superRefine((value, ctx) => {
    if (Date.parse(value.recordedAt) < Date.parse(value.original.grantedAt))
      ctx.addIssue({ code: 'custom', message: 'O recibo precede a concessão original.' })
  })

function digest(value: unknown) {
  return createHash('sha256').update(canonicalJson(value)).digest('hex')
}

function freezeRecord(value: z.infer<typeof recordSchema>) {
  return Object.freeze({
    ...value,
    original: Object.freeze(value.original),
    origin: Object.freeze(value.origin),
  })
}
export type IndependentEntitlementGrantRecord = ReturnType<typeof freezeRecord>

/** Exact persisted receipt, including its canonical namespace. A valid hash proves integrity;
 * the writer and database must still prove the original row and authenticated command context. */
export function assertIndependentEntitlementGrant(raw: unknown) {
  const parsed = z.strictObject({ record: recordSchema, recordHash: hash }).safeParse(raw)
  if (
    !parsed.success ||
    parsed.data.recordHash !==
      digest(['members.independent-entitlement-grant', 1, parsed.data.record])
  )
    throw new EntitlementAccessUnavailableError()
  return Object.freeze({
    record: freezeRecord(parsed.data.record),
    recordHash: parsed.data.recordHash,
  })
}

/** Proposed new native manual/gift grants only. The writer must also prove a new insertion;
 * parsing an original-looking historical row never qualifies its authority. */
export function captureIndependentEntitlementGrant(
  state: EntitlementState,
  origin: IndependentEntitlementGrantOrigin,
  recordedAt: Date,
) {
  const snapshotHash = snapshotHashOf(state)
  for (const date of [
    state.grantedAt,
    state.expiresAt,
    state.createdAt,
    state.updatedAt,
    recordedAt,
  ])
    if (date !== null && !boundedDate.safeParse(date).success)
      throw new EntitlementAccessUnavailableError()
  const { snapshot: _snapshot, ...metadata } = state,
    parsed = recordSchema.safeParse({
      version: 1,
      origin,
      recordedAt: recordedAt.toISOString(),
      original: {
        ...metadata,
        snapshotHash,
        grantedAt: state.grantedAt.toISOString(),
        expiresAt: state.expiresAt?.toISOString() ?? null,
        createdAt: state.createdAt.toISOString(),
        updatedAt: state.updatedAt.toISOString(),
      },
    })
  if (!parsed.success) throw new EntitlementAccessUnavailableError()
  return assertIndependentEntitlementGrant({
    record: parsed.data,
    recordHash: digest(['members.independent-entitlement-grant', 1, parsed.data]),
  })
}

function snapshotHashOf(state: EntitlementState) {
  const snapshot = state.snapshot
  if (
    !snapshot ||
    snapshot.productId !== state.productId ||
    snapshot.accessType !== state.accessType ||
    snapshot.courseRef !== state.courseRef ||
    snapshot.schemaVersion !== undefined ||
    snapshot.purchaseContract !== undefined ||
    !z.record(z.string(), z.json()).safeParse(snapshot).success ||
    new TextEncoder().encode(canonicalJson(snapshot)).byteLength > 128 * 1024
  )
    throw new EntitlementAccessUnavailableError()
  return digest(snapshot)
}

/** Mutable CAS and current dates are checked separately against the owned Admin timeline. */
export function assertIndependentEntitlementGrantBinding(raw: unknown, state: EntitlementState) {
  const receipt = assertIndependentEntitlementGrant(raw)
  if (
    !boundedDate.safeParse(state.grantedAt).success ||
    !boundedDate.safeParse(state.createdAt).success
  )
    throw new EntitlementAccessUnavailableError()
  const {
      version: _version,
      status: _status,
      expiresAt: _expires,
      revokedAt: _revoked,
      updatedAt: _updated,
      snapshot: _snapshot,
      ...current
    } = state,
    {
      version: _originalVersion,
      status: _originalStatus,
      expiresAt: _originalExpires,
      revokedAt: _originalRevoked,
      updatedAt: _originalUpdated,
      ...original
    } = receipt.record.original,
    identity = {
      ...current,
      grantedAt: state.grantedAt.toISOString(),
      createdAt: state.createdAt.toISOString(),
      snapshotHash: snapshotHashOf(state),
    }
  if (canonicalJson(identity) !== canonicalJson(original))
    throw new EntitlementAccessUnavailableError()
  return receipt
}
