import { and, eq, sql } from 'drizzle-orm'
import { EntitlementConflictError } from '../../../domain/entitlement/entitlement.errors'
import type { AccessWriteReceipt } from '../../../domain/ports/access-rights-repository.port'
import type { Database } from './db'
import {
  accessGrantSources,
  accessRightsOperations,
  profileReservationCancellations,
} from './schema'

export type AccessSourceTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]

export function sourceKey(source: { kind: string; id: string }) {
  return and(eq(accessGrantSources.kind, source.kind), eq(accessGrantSources.id, source.id))
}
export async function lockSource(
  tx: AccessSourceTransaction,
  source: { kind: string; id: string },
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`access-source:${source.kind}:${source.id}`}, 0))`,
  )
}
/** Commands spanning more than one operation share a total order before taking a source lock. */
export async function lockAccessOperations(
  tx: AccessSourceTransaction,
  ids: readonly string[],
  beforeSql: () => Promise<void> = async () => {},
) {
  for (const id of [...new Set(ids)].sort()) {
    await beforeSql()
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`access-operation:${id}`}, 0))`,
    )
  }
}
/** Historical read under the caller's operation fence, including a cancelled reservation. */
export async function readAccessOperation(
  tx: AccessSourceTransaction,
  operationId: string,
  beforeSql: () => Promise<void> = async () => {},
) {
  await beforeSql()
  const [row] = await tx
    .select()
    .from(accessRightsOperations)
    .where(eq(accessRightsOperations.id, operationId))
  return row ?? null
}
export async function replay(
  tx: AccessSourceTransaction,
  operationId: string,
  requestHash: string,
  onConflict?: () => Error,
  beforeSql: () => Promise<void> = async () => {},
) {
  await lockAccessOperations(tx, [operationId], beforeSql)
  await beforeSql()
  const [terminal] = await tx
    .select({ id: profileReservationCancellations.reservationOperationId })
    .from(profileReservationCancellations)
    .where(eq(profileReservationCancellations.reservationOperationId, operationId))
  if (terminal)
    throw (
      onConflict?.() ??
      new EntitlementConflictError('Operação de admissão cancelada; identidade terminal.')
    )
  const previous = await readAccessOperation(tx, operationId, beforeSql)
  if (!previous) return null
  if (previous.requestHash !== requestHash)
    throw (
      onConflict?.() ??
      new EntitlementConflictError('Esta operação já foi usada com outro comando.')
    )
  return { operationId, version: previous.resultVersion }
}
export async function finish(
  tx: AccessSourceTransaction,
  operationId: string,
  requestHash: string,
  version: number,
  now: Date,
  beforeSql: () => Promise<void> = async () => {},
): Promise<AccessWriteReceipt> {
  await beforeSql()
  await tx
    .insert(accessRightsOperations)
    .values({ id: operationId, requestHash, resultVersion: version, createdAt: now })
  return { operationId, version }
}
