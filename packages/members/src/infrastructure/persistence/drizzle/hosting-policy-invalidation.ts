import { createHash, randomUUID } from 'node:crypto'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { HOSTING_POLICY_VERSION } from '@sistemazero/core/multiplayer'
import { asc, eq, sql } from 'drizzle-orm'
import { HostingSourceUnavailableError } from '../../../domain/studio/hosting-source-state'
import type { Database } from './db'
import { hostingOutbox, studioHostingProjection as projection } from './hosting-schema'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
const MAX_ADMIN_HOSTING_PROJECTIONS = 4096

/** Under the actual account fence. Invalidates prior decisions without inventing publication/Auth proof. */
export async function invalidateHostingPoliciesAfterAdmin(
  tx: Transaction,
  input: {
    accountId: string
    actionId: string
    payloadHash: string
    now: Date
  },
) {
  const rows = await tx
    .select({
      profileId: projection.profileId,
      policyVersion: projection.policyVersion,
      rightsEpoch: projection.rightsEpoch,
      projectionHash: projection.projectionHash,
      deletionFencedAt: projection.deletionFencedAt,
    })
    .from(projection)
    .where(eq(projection.accountId, input.accountId))
    .orderBy(asc(projection.profileId))
    .limit(MAX_ADMIN_HOSTING_PROJECTIONS + 1)
    .for('update')
  if (rows.length > MAX_ADMIN_HOSTING_PROJECTIONS) throw new HostingSourceUnavailableError()
  if (!rows.length) return
  const changes = rows.map((row) => {
    const rightsEpoch = row.rightsEpoch + 1
    if (row.policyVersion > HOSTING_POLICY_VERSION || !Number.isSafeInteger(rightsEpoch))
      throw new HostingSourceUnavailableError()
    const projectionHash = createHash('sha256')
      .update(
        canonicalJson({
          version: 1,
          policyVersion: HOSTING_POLICY_VERSION,
          reason: 'administrative-recheck',
          previousHash: row.projectionHash,
          actionId: input.actionId,
          payloadHash: input.payloadHash,
        }),
      )
      .digest('hex')
    const payload = {
      version: 1,
      accountId: input.accountId,
      profileId: row.profileId,
      policyVersion: HOSTING_POLICY_VERSION,
      rightsEpoch,
      projectionHash,
      deletionFenced: row.deletionFencedAt !== null,
    }
    return { profileId: row.profileId, rightsEpoch, projectionHash, payload }
  })
  const values = changes.map(
    (change) =>
      sql`(${change.profileId}::uuid,${change.rightsEpoch}::bigint,${change.projectionHash}::text)`,
  )
  // Negative, expired cache only. authorizeExecution always recalculates actual sources;
  // independent confirmed permissions are preserved by that calculation, not these cache flags.
  await tx.execute(sql`update ${projection} as p set
    policy_version=${HOSTING_POLICY_VERSION},rights_epoch=v.epoch,projection_hash=v.hash,
    single_player_allowed=false,multiplayer_allowed=false,single_player_end=null,multiplayer_end=null,
    recheck_at=${input.now.toISOString()}::timestamptz,updated_at=${input.now.toISOString()}::timestamptz
    from (values ${sql.join(values, sql`,`)}) as v(profile_id,epoch,hash)
    where p.profile_id=v.profile_id and p.account_id=${input.accountId}::uuid`)
  await tx.insert(hostingOutbox).values(
    changes.map((change) => ({
      eventId: randomUUID(),
      aggregateId: change.profileId,
      aggregateVersion: change.rightsEpoch,
      kind: 'studio.hosting-policy-changed',
      payload: change.payload,
      payloadHash: createHash('sha256').update(canonicalJson(change.payload)).digest('hex'),
      createdAt: input.now,
      availableAt: input.now,
    })),
  )
}
