import { createHash } from 'node:crypto'
import { FinancialSourceReferenceSchema } from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { ENTITLEMENT_STATUSES } from './entitlement.status'
import {
  assertEntitlementAccessSnapshot,
  EntitlementAccessConflictError,
} from './entitlement-access-state'

const hash = z.string().regex(/^[a-f0-9]{64}$/),
  boundedDate = z
    .date()
    .refine((date) => date.getUTCFullYear() >= 100 && date.getUTCFullYear() <= 9999),
  instant = z.iso
    .datetime({ offset: true })
    .max(40)
    .refine((value) => boundedDate.safeParse(new Date(value)).success)
    .transform((value) => new Date(value).toISOString())

/** Actual scalar SQL metadata, read under the owning account and row locks. No commercial JSON. */
const rowSchema = z.object({
  id: IdentityUuidSchema,
  userId: IdentityUuidSchema,
  productId: IdentityUuidSchema,
  sourceKind: FinancialSourceReferenceSchema.shape.source.shape.kind,
  sourceId: IdentityUuidSchema,
  version: z.number().int().min(0).max(2147483647),
  status: z.enum(ENTITLEMENT_STATUSES),
  expiresAt: boundedDate.nullable(),
  revokedAt: boundedDate.nullable(),
  originalSnapshotHash: hash,
})

const stateSchema = z.strictObject({
  version: z.literal(1),
  entitlementId: IdentityUuidSchema,
  accountId: IdentityUuidSchema,
  productId: IdentityUuidSchema,
  source: FinancialSourceReferenceSchema.shape.source,
  entitlementVersion: rowSchema.shape.version,
  status: rowSchema.shape.status,
  expiresAt: instant.nullable(),
  revokedAt: instant.nullable(),
  originalSnapshotHash: hash,
  access: z.strictObject({
    revision: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
    snapshotHash: hash,
  }),
})

export const EntitlementAccessReconciliationSchema = z.strictObject({
  state: stateSchema,
  stateHash: hash,
  recordedAt: instant,
})
type State = z.infer<typeof stateSchema>
const digest = (state: State) =>
  createHash('sha256')
    .update(canonicalJson(['members.entitlement-access-reconciliation', 1, state]))
    .digest('hex')

function freezeRecord(record: z.infer<typeof EntitlementAccessReconciliationSchema>) {
  return Object.freeze({
    ...record,
    state: Object.freeze({
      ...record.state,
      source: Object.freeze({ ...record.state.source }),
      access: Object.freeze({ ...record.state.access }),
    }),
  })
}
export type EntitlementAccessReconciliation = ReturnType<typeof freezeRecord>

/** Storage bookkeeping only. Never a payment proof, independent Admin authority or lease renewal. */
export function assertEntitlementAccessReconciliation(
  raw: unknown,
): EntitlementAccessReconciliation {
  const parsed = EntitlementAccessReconciliationSchema.safeParse(raw)
  if (!parsed.success || digest(parsed.data.state) !== parsed.data.stateHash)
    throw new EntitlementAccessConflictError()
  return freezeRecord(parsed.data)
}

function actualState(rawRow: unknown, rawHead: unknown) {
  const row = rowSchema.safeParse(rawRow),
    head = assertEntitlementAccessSnapshot(rawHead)
  if (!row.success) throw new EntitlementAccessConflictError()
  const receipt = row.data,
    binding = head.proposal.binding
  if (
    binding.entitlementId !== receipt.id ||
    binding.accountId !== receipt.userId ||
    binding.productId !== receipt.productId ||
    binding.source.kind !== receipt.sourceKind ||
    binding.source.id !== receipt.sourceId ||
    binding.snapshotHash !== receipt.originalSnapshotHash
  )
    throw new EntitlementAccessConflictError()
  return {
    head,
    state: stateSchema.parse({
      version: 1,
      entitlementId: receipt.id,
      accountId: receipt.userId,
      productId: receipt.productId,
      source: { kind: receipt.sourceKind, id: receipt.sourceId },
      entitlementVersion: receipt.version,
      status: receipt.status,
      expiresAt: receipt.expiresAt?.toISOString() ?? null,
      revokedAt: receipt.revokedAt?.toISOString() ?? null,
      originalSnapshotHash: receipt.originalSnapshotHash,
      access: { revision: head.revision, snapshotHash: head.snapshotHash },
    }),
  }
}

/** Observe the real physical CAS even when normalization leaves the business revision unchanged. */
export function captureEntitlementAccessReconciliation(
  rawRow: unknown,
  rawHead: unknown,
  recordedAt: string,
) {
  const { state, head } = actualState(rawRow, rawHead),
    at = instant.safeParse(recordedAt)
  if (!at.success || Date.parse(at.data) < Date.parse(head.recordedAt))
    throw new EntitlementAccessConflictError()
  return assertEntitlementAccessReconciliation({
    state,
    stateHash: digest(state),
    recordedAt: at.data,
  })
}

/** Integrity check only; callers must separately validate the current financial/Admin authorities. */
export function inspectEntitlementAccessReconciliation(
  rawRecord: unknown,
  rawRow: unknown,
  rawHead: unknown,
  asOf: string,
) {
  let record: EntitlementAccessReconciliation, actual: ReturnType<typeof actualState>
  try {
    record = assertEntitlementAccessReconciliation(rawRecord)
    actual = actualState(rawRow, rawHead)
  } catch {
    return { status: 'unmatched' as const, reason: 'invalid-reconciliation' as const }
  }
  const at = instant.safeParse(asOf)
  if (
    !at.success ||
    Date.parse(record.recordedAt) > Date.parse(at.data) ||
    Date.parse(record.recordedAt) < Date.parse(actual.head.recordedAt)
  )
    return { status: 'unmatched' as const, reason: 'observation-time-conflict' as const }
  if (record.stateHash === digest(actual.state))
    return { status: 'matched' as const, via: 'exact' as const, record }
  const previous = record.state,
    natural =
      previous.status === 'active' &&
      actual.state.status === 'expired' &&
      previous.entitlementVersion < 2147483647 &&
      actual.state.entitlementVersion === previous.entitlementVersion + 1 &&
      previous.expiresAt !== null &&
      Date.parse(previous.expiresAt) <= Date.parse(at.data) &&
      digest({
        ...previous,
        status: 'expired',
        entitlementVersion: previous.entitlementVersion + 1,
      }) === digest(actual.state)
  return natural
    ? { status: 'matched' as const, via: 'natural-expiration' as const, record }
    : { status: 'unmatched' as const, reason: 'physical-state-conflict' as const }
}
