import { ConversationDeliveryLifecycleRecordSchema } from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import { ResolvedStaffConversationAuthorizationSchema } from '@sistemazero/core/staff'
import { eq, sql } from 'drizzle-orm'
import {
  ConfirmSystemTeamBroadcastSchema,
  PrepareSystemTeamBroadcastSchema,
  SystemTeamBroadcastConflictError,
} from '../../../domain/conversations/system-team-broadcast'
import { canonicalJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import {
  systemTeamBroadcasts as broadcasts,
  systemTeamBroadcastRecipients as recipients,
} from './schema'

export type BroadcastTransaction = Parameters<Parameters<Database['transaction']>[0]>[0]
export function broadcastRequestHash(actorId: string, command: unknown) {
  return sha256Hex(
    canonicalJson({
      purpose: 'system_team_broadcast_v1',
      actorId,
      command: PrepareSystemTeamBroadcastSchema.parse(command),
    }),
  )
}
export async function readBroadcast(tx: BroadcastTransaction, id: string, lock = true) {
  const query = tx.select().from(broadcasts).where(eq(broadcasts.id, id)),
    [row] = lock ? await query.for('update') : await query
  if (!row) throw new SystemTeamBroadcastConflictError()
  return validateBroadcastRecord(row)
}
/** Shared pure validation: a query must not weaken the worker's durable-purpose checks. */
export function validateBroadcastRecord(row: typeof broadcasts.$inferSelect) {
  const parsedCommand = PrepareSystemTeamBroadcastSchema.safeParse(row.command),
    parsedPrepared = ResolvedStaffConversationAuthorizationSchema.safeParse(row.preparedAuthority)
  if (!parsedCommand.success || !parsedPrepared.success)
    throw new SystemTeamBroadcastConflictError()
  const command = parsedCommand.data,
    prepared = parsedPrepared.data
  const assertAccepted = (proof: typeof prepared, at: Date) => {
    if (
      !Number.isFinite(at.getTime()) ||
      proof.request.actor.userId !== row.actorId ||
      proof.request.action !== 'manage' ||
      Date.parse(proof.checkedAt) > at.getTime() ||
      Date.parse(proof.validUntil) <= at.getTime()
    )
      throw new SystemTeamBroadcastConflictError()
  }
  assertAccepted(prepared, row.createdAt)
  if (
    row.purpose !== 'system_team_broadcast_v1' ||
    command.id !== row.id ||
    row.requestHash !== broadcastRequestHash(row.actorId, command)
  )
    throw new SystemTeamBroadcastConflictError()
  if (row.confirmedAt) {
    const proof = ResolvedStaffConversationAuthorizationSchema.safeParse(row.confirmedAuthority),
      confirmation = ConfirmSystemTeamBroadcastSchema.safeParse(row.confirmation)
    if (!proof.success || !confirmation.success) throw new SystemTeamBroadcastConflictError()
    assertAccepted(proof.data, row.confirmedAt)
    if (
      confirmation.data.broadcastId !== row.id ||
      row.confirmedAt.getTime() < row.createdAt.getTime() ||
      row.confirmedAt.getTime() >= row.createdAt.getTime() + 30 * 60_000
    )
      throw new SystemTeamBroadcastConflictError()
  }
  return row
}
export async function broadcastManifest(
  tx: BroadcastTransaction,
  row: typeof broadcasts.$inferSelect,
) {
  const [manifest] = await tx.execute<{ hash: string; count: number; profileIds: string[] }>(sql`
    select encode(sha256(convert_to(jsonb_build_object(
      'purpose','system_team_broadcast_manifest_v1','requestHash',${row.requestHash}::text,
      'targets',coalesce(jsonb_agg(jsonb_build_array(r.profile_id,r.profile_snapshot,r.display_name,r.conversation_id,r.message_id) order by r.profile_id),'[]'::jsonb)
    )::text,'UTF8')),'hex') as hash,count(*)::int as count,coalesce(array_agg(r.profile_id order by r.profile_id),'{}'::uuid[]) as "profileIds"
    from ${recipients} r where r.broadcast_id=${row.id}::uuid`)
  if (!manifest) throw new SystemTeamBroadcastConflictError()
  return manifest
}
export function readBroadcastRecipient(row: typeof recipients.$inferSelect) {
  const parsed = ConversationDeliveryLifecycleRecordSchema.safeParse({
    profileId: row.profileId,
    profile: row.profileSnapshot,
  })
  if (
    !parsed.success ||
    parsed.data.profile?.status !== 'active' ||
    parsed.data.profile.admissionState !== 'ready' ||
    !parsed.data.profile.custody
  )
    throw new SystemTeamBroadcastConflictError()
  return parsed.data.profile
}
