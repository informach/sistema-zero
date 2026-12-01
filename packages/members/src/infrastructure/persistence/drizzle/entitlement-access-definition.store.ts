import { eq } from 'drizzle-orm'
import {
  captureEntitlementAccessDefinition,
  EntitlementAccessUnavailableError,
} from '../../../domain/entitlement/entitlement-access-definition'
import type { Database } from './db'
import {
  entitlementAccessDefinitions as definitions,
  entitlementAccessIntervals as intervals,
} from './entitlement-access-schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
type Captured = ReturnType<typeof captureEntitlementAccessDefinition>

export const ENTITLEMENT_ACCESS_DEFINITION_BATCH_LIMIT = 260
export const ENTITLEMENT_ACCESS_DEFINITION_BATCH_BYTES = 4 * 1024 * 1024
const INTERVAL_INSERT_BATCH = 256

/** Data storage inside the caller's transaction. These definitions alone grant no rights. */
export class DrizzleEntitlementAccessDefinitionStore {
  constructor(private readonly tx: Transaction) {}

  async sealAll(raw: readonly unknown[], recordedAt: Date): Promise<readonly Captured[]> {
    if (raw.length > ENTITLEMENT_ACCESS_DEFINITION_BATCH_LIMIT)
      throw new EntitlementAccessUnavailableError()
    const now = new Date(recordedAt.getTime())
    if (
      !Number.isFinite(now.getTime()) ||
      now.getUTCFullYear() < 100 ||
      now.getUTCFullYear() > 9999
    )
      throw new EntitlementAccessUnavailableError()
    // Capture and budget the complete batch before the first write or lock.
    const unique = new Map<string, Captured>()
    let bytes = 0
    for (const input of raw) {
      const captured = captureEntitlementAccessDefinition(input)
      if (!unique.has(captured.definitionHash)) {
        bytes += new TextEncoder().encode(captured.body).byteLength
        if (bytes > ENTITLEMENT_ACCESS_DEFINITION_BATCH_BYTES)
          throw new EntitlementAccessUnavailableError()
        unique.set(captured.definitionHash, captured)
      }
    }
    // All callers acquire shared definition locks in the same hash order.
    const batch = [...unique.values()].sort((a, b) =>
      a.definitionHash.localeCompare(b.definitionHash),
    )
    for (const captured of batch) {
      const { definition, definitionHash, body } = captured
      const inserted = await this.tx
        .insert(definitions)
        .values({
          definitionHash,
          body,
          status: definition.status,
          reason: definition.status === 'review' ? definition.reason : null,
          intervalCount: definition.intervals.length,
          sealed: false,
          createdAt: now,
        })
        .onConflictDoNothing()
        .returning({ hash: definitions.definitionHash })
      if (!inserted.length) {
        const [existing] = await this.tx
          .select()
          .from(definitions)
          .where(eq(definitions.definitionHash, definitionHash))
          .for('update')
        if (
          !existing?.sealed ||
          existing.body !== body ||
          existing.status !== definition.status ||
          existing.intervalCount !== definition.intervals.length
        )
          throw new EntitlementAccessUnavailableError()
        continue
      }
      for (let offset = 0; offset < definition.intervals.length; offset += INTERVAL_INSERT_BATCH) {
        await this.tx.insert(intervals).values(
          definition.intervals.slice(offset, offset + INTERVAL_INSERT_BATCH).map((period) => ({
            definitionHash,
            startsAt: new Date(period.startsAt),
            endsAt: period.endsAt === null ? null : new Date(period.endsAt),
          })),
        )
      }
      await this.tx
        .update(definitions)
        .set({ sealed: true })
        .where(eq(definitions.definitionHash, definitionHash))
    }
    return Object.freeze(batch.map((captured) => Object.freeze(captured)))
  }
}
