import { and, eq, sql } from 'drizzle-orm'
import { type AccessSourceTransaction, lockSource } from './access-source-ledger'
import {
  accessGrantSources,
  accessGrants,
  accessSourceEndings,
  accessWorkContinuity,
  accessWorkStarts,
} from './schema'

/** Caller holds the original source lock. Issuance takes the same lock first. */
export async function revokeDerivedContinuity(
  tx: AccessSourceTransaction,
  source: { kind: string; id: string },
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const receipts = await tx
    .select({ id: accessWorkContinuity.receiptId })
    .from(accessWorkContinuity)
    .innerJoin(accessWorkStarts, eq(accessWorkStarts.id, accessWorkContinuity.workStartId))
    .where(
      and(eq(accessWorkStarts.sourceKind, source.kind), eq(accessWorkStarts.sourceId, source.id)),
    )
    .orderBy(accessWorkContinuity.receiptId)
  for (const receipt of receipts) {
    const derived = { kind: 'work_continuity', id: receipt.id }
    await lockSource(tx, derived, beforeSql)
    await beforeSql()
    const [revoked] = await tx
      .update(accessGrantSources)
      .set({
        state: 'revoked',
        updatedAt: now,
        version: sql`case when ${accessGrantSources.state} = 'revoked' then ${accessGrantSources.version} else ${accessGrantSources.version} + 1 end`,
      })
      .where(and(eq(accessGrantSources.kind, derived.kind), eq(accessGrantSources.id, derived.id)))
      .returning({ version: accessGrantSources.version })
    if (!revoked) continue // A security-denied receipt legitimately has no derived source.
    await beforeSql()
    await tx
      .update(accessGrants)
      .set({ status: 'revoked', revokedAt: now })
      .where(
        and(
          eq(accessGrants.sourceKind, derived.kind),
          eq(accessGrants.sourceId, derived.id),
          eq(accessGrants.status, 'active'),
        ),
      )
    await beforeSql()
    await tx
      .insert(accessSourceEndings)
      .values({
        sourceKind: derived.kind,
        sourceId: derived.id,
        sourceVersion: revoked.version,
        cause: 'security_revoked',
        endedAt: now,
      })
      .onConflictDoUpdate({
        target: [accessSourceEndings.sourceKind, accessSourceEndings.sourceId],
        set: { cause: 'security_revoked', sourceVersion: revoked.version, endedAt: now },
        setWhere: eq(accessSourceEndings.cause, 'commercial_end'),
      })
  }
}
