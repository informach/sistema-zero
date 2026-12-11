import {
  FamilyRenewalFactsRequestSchema,
  FamilyRenewalFactsResponseSchema,
  familyRenewalFactContracts,
} from '@sistemazero/core/commerce/family-renewal'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { and, eq, inArray, sql } from 'drizzle-orm'
import {
  type FamilyRenewalFactsReader,
  FamilyRenewalFactsUnavailableError,
} from '../../../domain/ports/family-renewal-facts.port'
import {
  familyRenewalStatus,
  matchesFamilyRenewalContract,
} from '../../../domain/subscription/family-renewal'
import type { Database } from './db'
import { subscriptions } from './schema'

/** One bounded SQL read; private billing/card columns never leave this service. */
export class DrizzleFamilyRenewalFactsReader implements FamilyRenewalFactsReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}
  async read(consumerId: string, raw: Parameters<FamilyRenewalFactsReader['read']>[1]) {
    const window = createAuthorityWindow({
      clock: this.clock,
      unavailable: () => new FamilyRenewalFactsUnavailableError(),
    })
    const input = FamilyRenewalFactsRequestSchema.parse(raw)
    const contracts = familyRenewalFactContracts(input)
    try {
      const rows = await this.db.transaction(
        async (tx) => {
          const ms = String(window.remainingMs())
          await tx.execute(
            sql`select set_config('statement_timeout', ${ms}, true), set_config('lock_timeout', ${ms}, true)`,
          )
          window.current()
          return tx
            .select({
              id: subscriptions.id,
              consumerId: subscriptions.consumerId,
              metadata: subscriptions.metadata,
              status: subscriptions.status,
              cancelRequestedAt: subscriptions.cancelRequestedAt,
            })
            .from(subscriptions)
            .where(
              and(
                eq(subscriptions.consumerId, consumerId),
                inArray(
                  subscriptions.id,
                  contracts.map(({ target }) => target.subscriptionId),
                ),
              ),
            )
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      )
      window.current()
      const byId = new Map(rows.map((row) => [row.id, row]))
      const response = FamilyRenewalFactsResponseSchema.parse({
        request: input,
        window: window.snapshot(),
        facts: contracts.map(({ familyId, target }) => {
          const row = byId.get(target.subscriptionId)
          return row && matchesFamilyRenewalContract(row, consumerId, familyId, target)
            ? { target, resolution: 'found', status: familyRenewalStatus(row) }
            : { target, resolution: 'unqualified', status: null }
        }),
      })
      window.current()
      return response
    } catch {
      throw new FamilyRenewalFactsUnavailableError()
    }
  }
}
