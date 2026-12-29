import { eq, type SQLWrapper, sql } from 'drizzle-orm'
import type { AccessSourceTransaction } from './access-source-ledger'
import { entitlements } from './schema'

/** Fato V1 atual no mesmo statement/snapshot do consumidor; ausência nunca equivale a válido. */
export function legacySourceCurrentPredicate(source: {
  kind: SQLWrapper
  id: SQLWrapper
  legacyVersion: SQLWrapper
}) {
  return sql`(${source.kind} <> 'legacy' or exists (
    select 1 from ${entitlements} legacy_v1
    where legacy_v1.id = ${source.id}
      and ${source.legacyVersion} is not null
      and legacy_v1.version = ${source.legacyVersion}
      and legacy_v1.status <> 'revoked'
  ))`
}

/** O chamador já detém a fonte: fonte → matrícula SHARE também é a ordem do migrador. */
export async function lockCurrentLegacySource(
  tx: AccessSourceTransaction,
  source: { kind: string; id: string; legacyEntitlementVersion: number | null },
) {
  if (source.kind !== 'legacy') return true
  const [row] = await tx
    .select({ version: entitlements.version, status: entitlements.status })
    .from(entitlements)
    .where(eq(entitlements.id, source.id))
    .for('share')
  return (
    row !== undefined &&
    source.legacyEntitlementVersion !== null &&
    row.version === source.legacyEntitlementVersion &&
    row.status !== 'revoked'
  )
}
