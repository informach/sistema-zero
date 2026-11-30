import { createHash } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { EntitlementConflictError } from './entitlement.errors'
import { ENTITLEMENT_SOURCE_KINDS, ENTITLEMENT_STATUSES } from './entitlement.status'

const hash = z.string().regex(/^[a-f0-9]{64}$/)
const instant = z
  .union([z.date(), z.iso.datetime({ offset: true })])
  .refine((value) => {
    const date = value instanceof Date ? value : new Date(value)
    return (
      Number.isFinite(date.getTime()) &&
      date.getUTCFullYear() >= 100 &&
      date.getUTCFullYear() <= 9999
    )
  })
  .transform((value) => (value instanceof Date ? value : new Date(value)).toISOString())
const sourceId = z.string().min(1).max(4096)
const fields = {
  id: IdentityUuidSchema,
  recordVersion: z.union([z.literal(1), z.literal(2)]),
  entitlementId: IdentityUuidSchema,
  ownerId: IdentityUuidSchema,
  actorId: IdentityUuidSchema,
  productId: IdentityUuidSchema,
  sourceKind: z.enum(ENTITLEMENT_SOURCE_KINDS),
  sourceId,
  previousVersion: z.number().int().min(0).max(2147483646),
  resultingVersion: z.number().int().min(1).max(2147483647),
  action: z.enum(['revoke', 'expire', 'extend']),
  effectiveAt: instant,
  requestedExpiresAt: instant.nullable(),
  previousStatus: z.enum(ENTITLEMENT_STATUSES),
  previousExpiresAt: instant.nullable(),
  previousRevokedAt: instant.nullable(),
  resultingStatus: z.enum(ENTITLEMENT_STATUSES),
  resultingExpiresAt: instant.nullable(),
  resultingRevokedAt: instant.nullable(),
  snapshotHash: hash,
  createdAt: instant,
}
const base = z.strictObject(fields)
type Definition = z.output<typeof base>
function coherent(value: Definition) {
  return (
    value.resultingVersion === value.previousVersion + 1 &&
    (value.recordVersion === 1
      ? value.requestedExpiresAt === null
      : value.action === 'extend'
        ? value.requestedExpiresAt !== null &&
          Date.parse(value.requestedExpiresAt) > Date.parse(value.effectiveAt)
        : value.requestedExpiresAt === null) &&
    (value.action === 'extend'
      ? value.resultingStatus === 'active'
      : value.action === 'revoke'
        ? value.resultingStatus === 'revoked'
        : value.resultingStatus === 'expired' || value.resultingStatus === 'revoked')
  )
}
const definitionSchema = base.refine(coherent)
const recordSchema = z.strictObject({ ...fields, payloadHash: hash }).refine(coherent)
export const EntitlementAdminActionScopeSchema = z.strictObject({
  entitlementId: IdentityUuidSchema,
  ownerId: IdentityUuidSchema,
  productId: IdentityUuidSchema,
  sourceKind: z.enum(ENTITLEMENT_SOURCE_KINDS),
  sourceId,
  snapshotHash: hash,
})
export type EntitlementAdminActionScope = z.output<typeof EntitlementAdminActionScopeSchema>
export type EntitlementAdminActionRecord = Readonly<z.output<typeof recordSchema>>
export type EntitlementAdminActionRead =
  | { status: 'verified'; record: EntitlementAdminActionRecord; intentKnown: boolean }
  | {
      status: 'unresolved'
      reason: 'unsupported-version' | 'invalid-record' | 'binding-conflict' | 'hash-mismatch'
    }

/** Original V1 and explicit-intent V2 producer encoding, shared with the persisted reader. */
export function hashEntitlementAdminAction(value: unknown): string {
  const parsed = definitionSchema.safeParse(value)
  if (!parsed.success)
    throw new EntitlementConflictError('O registro da alteração administrativa é inválido.')
  return definitionHash(parsed.data)
}
function definitionHash(value: Definition): string {
  let body: unknown = value
  if (value.recordVersion === 1) {
    const { recordVersion: _format, requestedExpiresAt: _unknown, ...original } = value
    body = { version: 1, ...original }
  }
  return createHash('sha256').update(canonicalJson(body)).digest('hex')
}

/**
 * Reads private persisted evidence. Hash/shape alone never authenticate an arbitrary request.
 * The expected binding must come from the actual frozen entitlement, not from this record itself.
 */
export function readEntitlementAdminAction(
  value: unknown,
  expected: EntitlementAdminActionScope,
): EntitlementAdminActionRead {
  if (
    value &&
    typeof value === 'object' &&
    'recordVersion' in value &&
    value.recordVersion !== 1 &&
    value.recordVersion !== 2
  )
    return { status: 'unresolved', reason: 'unsupported-version' }
  const parsed = recordSchema.safeParse(value)
  if (!parsed.success) return { status: 'unresolved', reason: 'invalid-record' }
  const binding = EntitlementAdminActionScopeSchema.safeParse(expected),
    record = parsed.data
  if (
    !binding.success ||
    record.entitlementId !== binding.data.entitlementId ||
    record.ownerId !== binding.data.ownerId ||
    record.productId !== binding.data.productId ||
    record.sourceKind !== binding.data.sourceKind ||
    record.sourceId !== binding.data.sourceId ||
    record.snapshotHash !== binding.data.snapshotHash
  )
    return { status: 'unresolved', reason: 'binding-conflict' }
  const { payloadHash, ...definition } = record
  if (definitionHash(definition) !== payloadHash)
    return { status: 'unresolved', reason: 'hash-mismatch' }
  return {
    status: 'verified',
    record: Object.freeze(record),
    intentKnown: record.recordVersion === 2 || record.action !== 'extend',
  }
}
