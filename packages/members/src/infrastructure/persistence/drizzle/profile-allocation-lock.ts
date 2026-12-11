import { sql } from 'drizzle-orm'
import type { AccessSourceTransaction } from './access-source-ledger'

/** Source then allocation: IDs remain global across different sources. */
export async function lockProfileAllocation(tx: AccessSourceTransaction, allocationId: string) {
  await tx.execute(
    sql`select pg_advisory_xact_lock(hashtextextended(${`profile-allocation:${allocationId}`}, 0))`,
  )
}
