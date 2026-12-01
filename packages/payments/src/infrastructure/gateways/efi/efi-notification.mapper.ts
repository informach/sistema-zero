import type {
  ProviderNotification,
  ProviderNotificationEntry,
} from '../../../domain/ports/payment-gateway.port'
import { ProviderCreationEvidenceError } from '../../../domain/ports/provider-creation-observation'

function invalid(): never {
  throw new ProviderCreationEvidenceError()
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid()
  return value as Record<string, unknown>
}
function id(value: unknown): string {
  if (typeof value === 'string' && /^[1-9]\d{0,63}$/.test(value)) return value
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) return String(value)
  return invalid()
}
function reference(value: unknown): string | undefined {
  if (value == null || value === '') return undefined
  if (typeof value !== 'string' || !/^[\x20-\x7e]{1,256}$/.test(value)) return invalid()
  return value
}
function identifier(
  entry: Record<string, unknown>,
  identifiers: Record<string, unknown>,
  key: string,
): string | undefined {
  const nested = identifiers[key] == null ? undefined : id(identifiers[key])
  const root = entry[key] == null ? undefined : id(entry[key])
  if (nested && root && nested !== root) return invalid()
  return nested ?? root
}
function candidate(references: Set<string>): { localReference?: string; referenceConflict?: true } {
  if (references.size > 1) return { referenceConflict: true }
  const [value] = references
  return value ? { localReference: value } : {}
}

/** IDs and candidates only. Status, order, messages and amounts in a token cannot settle money. */
export function parseProviderNotification(raw: unknown): ProviderNotification {
  const response = object(raw)
  if (response.code !== undefined && response.code !== 200) return invalid()
  const data = response.data
  if (!Array.isArray(data) || data.length > 4096) return invalid()
  const charges = new Map<string, { parents: Set<string | undefined>; references: Set<string> }>()
  const parents = new Map<string, Set<string>>()
  for (const value of data) {
    const entry = object(value)
    const identifiers = entry.identifiers == null ? {} : object(entry.identifiers)
    const chargeId = identifier(entry, identifiers, 'charge_id')
    const subscriptionId = identifier(entry, identifiers, 'subscription_id')
    const localReference = reference(entry.custom_id)
    if (!chargeId && !subscriptionId) return invalid()
    if (
      entry.type != null &&
      (typeof entry.type !== 'string' ||
        !['charge', 'subscription', 'subscription_charge'].includes(entry.type))
    )
      return invalid()
    if (subscriptionId) {
      const refs = parents.get(subscriptionId) ?? new Set<string>()
      // Invoice metadata is not the subscription's own identity reference.
      if (localReference && !chargeId) refs.add(localReference)
      parents.set(subscriptionId, refs)
    }
    if (!chargeId) continue
    const charge = charges.get(chargeId) ?? {
      parents: new Set<string | undefined>(),
      references: new Set<string>(),
    }
    charge.parents.add(subscriptionId)
    if (localReference) charge.references.add(localReference)
    charges.set(chargeId, charge)
  }
  const entries = [...charges].map(([chargeId, record]): ProviderNotificationEntry => {
    const [parent] = record.parents
    return {
      chargeId,
      subscriptionId: record.parents.size === 1 ? parent : undefined,
      ...(record.parents.size > 1 ? { referenceConflict: true } : candidate(record.references)),
    }
  })
  return {
    chargeIds: [...charges.keys()],
    entries,
    subscriptions: [...parents].map(([subscriptionId, references]) => ({
      subscriptionId,
      ...candidate(references),
    })),
  }
}

export function parseNotificationEntries(raw: unknown): ProviderNotificationEntry[] {
  return parseProviderNotification(raw).entries ?? []
}

export function parseNotification(raw: unknown): string[] {
  return parseProviderNotification(raw).chargeIds
}
