import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { eq, sql } from 'drizzle-orm'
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

export class DrizzleIndependentEntitlementGrantWriter implements IndependentEntitlementGrantWriter {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async commit(
    input: Parameters<IndependentEntitlementGrantWriter['commit']>[0],
  ): ReturnType<IndependentEntitlementGrantWriter['commit']> {
    if (input.items.length > 130 || !IdentityUuidSchema.safeParse(input.accountId).success)
      throw new EntitlementAccessUnavailableError()
    const accountId = input.accountId,
      capturedOrigin = captureIndependentEntitlementGrantOrigin(input.origin),
      at = new Date(this.clock().getTime()),
      originals = input.items.map((item) => structuredClone(item.toSnapshot())),
      receipts = originals.map((state) =>
        captureIndependentEntitlementGrant(state, capturedOrigin, at),
      ),
      deliveryId = capturedOrigin.kind === 'internal-command' ? capturedOrigin.deliveryId : null
    if (
      originals.some((state) => state.userId !== accountId) ||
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
      throw error
    }
  }
}
