import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { eq, sql } from 'drizzle-orm'
import { z } from 'zod'
import { EntitlementAggregate } from '../../../domain/entitlement/entitlement.aggregate'
import { EntitlementAccessUnavailableError } from '../../../domain/entitlement/entitlement-access-definition'
import {
  captureIndependentEntitlementGrant,
  captureIndependentEntitlementGrantOrigin,
} from '../../../domain/entitlement/independent-entitlement-grant'
import type { IndependentEntitlementGrantWriter } from '../../../domain/ports/independent-entitlement-grant.port'
import { lockBillingAccount } from './billing-owner-lock'
import type { Database } from './db'
import { DrizzleEntitlementRepository } from './entitlement.repository'
import { DrizzleIndependentEntitlementAccessStore } from './independent-entitlement-access.store'
import { processedWebhooks } from './schema'

// A losing delivery must roll back its entire batch, including definitions and original receipts.
class DuplicateIndependentDelivery extends Error {}
class ExistingIndependentGrantConflict extends Error {}

const existingClaimsSchema = z
  .array(
    z.strictObject({
      id: IdentityUuidSchema,
      version: z.number().int().min(0).max(2147483647),
    }),
  )
  .max(130)

export class DrizzleIndependentEntitlementGrantWriter implements IndependentEntitlementGrantWriter {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async commit(
    input: Parameters<IndependentEntitlementGrantWriter['commit']>[0],
  ): ReturnType<IndependentEntitlementGrantWriter['commit']> {
    const owner = IdentityUuidSchema.safeParse(input.accountId)
    if (input.items.length > 130 || !owner.success) throw new EntitlementAccessUnavailableError()
    const accountId = owner.data,
      capturedOrigin = captureIndependentEntitlementGrantOrigin(input.origin),
      at = new Date(this.clock().getTime()),
      originals = input.items.map((item) => structuredClone(item.toSnapshot())),
      receipts = originals.map((state) =>
        captureIndependentEntitlementGrant(state, capturedOrigin, at),
      ),
      deliveryId = capturedOrigin.kind === 'internal-command' ? capturedOrigin.deliveryId : null
    const claims = existingClaimsSchema.safeParse(input.requiredExisting ?? [])
    if (!claims.success) throw new EntitlementAccessUnavailableError()
    const requiredExisting = claims.data
    const combinedIds = [
      ...originals.map((item) => item.id.toLowerCase()),
      ...requiredExisting.map((item) => item.id),
    ]
    if (
      combinedIds.length > 130 ||
      new Set(combinedIds).size !== combinedIds.length ||
      originals.some((state) => state.userId.toLowerCase() !== accountId) ||
      new TextEncoder().encode(JSON.stringify(originals)).byteLength > 4 * 1024 * 1024
    )
      throw new EntitlementAccessUnavailableError()
    try {
      return await this.db.transaction(async (tx) => {
        await tx.execute(sql`set local lock_timeout='1500ms'`)
        await tx.execute(sql`set local statement_timeout='5000ms'`)
        await lockBillingAccount(tx, accountId)
        if (deliveryId) {
          const [processed] = await tx
            .select({ id: processedWebhooks.deliveryId })
            .from(processedWebhooks)
            .where(eq(processedWebhooks.deliveryId, deliveryId))
            .limit(1)
          if (processed) return 'duplicate-delivery'
          if (combinedIds.length === 0) throw new EntitlementAccessUnavailableError()
        }
        await tx.execute(
          sql`select set_config('members.independent_entitlement_origin',${JSON.stringify(capturedOrigin)},true)`,
        )
        const inserted = await new DrizzleEntitlementRepository(tx).saveMany(
          originals.map((state) => EntitlementAggregate.restore(state)),
        )
        if (!inserted) return 'conflict'
        if (originals.length) {
          const store = new DrizzleIndependentEntitlementAccessStore(tx, accountId)
          await store.recordNew(receipts)
          await store.reconcile(
            originals.map((state) => state.id),
            at,
          )
        }
        // This read belongs to the transaction that acknowledges the delivery. A failed
        // existing proof rolls back new siblings, originals, heads and the marker together.
        if (requiredExisting.length) {
          const proofAt = new Date(this.clock().getTime())
          const existing = await new DrizzleEntitlementRepository(tx).readAccessByIds(
            accountId,
            requiredExisting.map((item) => item.id),
            proofAt,
          )
          for (const claim of requiredExisting) {
            const model = existing.get(claim.id)
            if (!model) throw new EntitlementAccessUnavailableError()
            if (model.version !== claim.version) throw new ExistingIndependentGrantConflict()
            if (
              model.userId !== accountId ||
              model.resolution.status !== 'active' ||
              model.resolution.authority !== 'independent' ||
              !model.isActiveAt(proofAt)
            )
              throw new EntitlementAccessUnavailableError()
          }
        }
        if (deliveryId) {
          const marker = await tx
            .insert(processedWebhooks)
            .values({
              deliveryId,
              eventName: 'grant-manual.independent',
            })
            .onConflictDoNothing({ target: processedWebhooks.deliveryId })
            .returning({ id: processedWebhooks.deliveryId })
          if (!marker.length) throw new DuplicateIndependentDelivery()
        }
        return 'committed'
      })
    } catch (error) {
      if (error instanceof DuplicateIndependentDelivery) return 'duplicate-delivery'
      if (error instanceof ExistingIndependentGrantConflict) return 'conflict'
      throw error
    }
  }
}
