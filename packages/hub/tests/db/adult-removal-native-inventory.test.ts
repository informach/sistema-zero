import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { qualifyAdultRemovalPeerDestination } from '@sistemazero/core/account-removal/peer'
import { sql } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { DrizzleAdultRemovalPeerRepository } from '../../src/infrastructure/persistence/drizzle/adult-removal-peer.repository'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'

const raw = process.env.TEST_DATABASE_URL
const at = Date.parse('2026-12-03T12:00:00.000Z')
// Prova SQL de inventário; a janela do propósito é fixture interna, não fonte Auth real.
describe.skipIf(!raw)('inventário adulto Hub por namespace', () => {
  let connection: DbConnection
  let admin: ReturnType<typeof postgres>
  const name = `hub_removal_inventory_${randomUUID().replaceAll('-', '')}`
  beforeAll(async () => {
    if (!raw) throw new Error('URL ausente.')
    const url = new URL(raw)
    if (!['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
      throw new Error('Banco local obrigatório.')
    url.pathname = '/postgres'
    admin = postgres(url.toString(), { max: 1, onnotice: () => {} })
    await admin.unsafe(`create database "${name}"`)
    url.pathname = `/${name}`
    connection = createDbConnection(url.toString(), { max: 3 })
    await migrate(connection.db, {
      migrationsFolder: path.join(
        import.meta.dir,
        '../../src/infrastructure/persistence/drizzle/migrations',
      ),
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
  }, 60_000)
  afterAll(async () => {
    try {
      await connection?.close()
    } finally {
      if (admin) {
        try {
          await admin.unsafe(`drop database "${name}"`)
        } finally {
          await admin.end({ timeout: 2 })
        }
      }
    }
  })
  function purge(accountId: string, operationId: string = randomUUID()) {
    return new DrizzleAdultRemovalPeerRepository(connection.db, () => new Date(at + 10)).purge(
      {
        purpose: 'adult_removal_peer_v2',
        namespace: 'hub',
        operationId,
        target: { kind: 'adult_account', accountId },
        expectedPurposeHash: 'a'.repeat(64),
      },
      () => at + 10,
    )
  }
  test('efeito novo adulto pendente impede finalização e criança com mesmo UUID não pertence ao adulto', async () => {
    const accountId = randomUUID(),
      db = connection.db
    for (const kind of ['adult_account', 'learner_profile'] as const) {
      const subject = {
          subjectKind: kind,
          subjectId: accountId,
          creatorAccountSnapshotId: accountId,
          subjectCreatedAt: kind === 'adult_account' ? null : '2026-01-01T00:00:00.000000Z',
        },
        id = randomUUID()
      await db.execute(sql`insert into hub.general_moderation_decisions (id,moderator_id,target_type,target_id,action,subject,legacy_state,command_hash,result,created_at)
        values (${id}::uuid,${randomUUID()}::uuid,'subject',${accountId}::uuid,'hide',${JSON.stringify(subject)}::jsonb,'known',${'a'.repeat(64)},'{}'::jsonb,${new Date(at).toISOString()}::timestamptz)`)
      await db.execute(sql`insert into hub.general_moderation_outbox (id,decision_id,decision_action,subject,payload,payload_hash,next_attempt_at)
        values (${randomUUID()}::uuid,${id}::uuid,'hide',${JSON.stringify(subject)}::jsonb,${JSON.stringify({ kind: 'mural_moderation_message', subject })}::jsonb,${'b'.repeat(64)},${new Date(at).toISOString()}::timestamptz)`)
    }
    const receipt = await purge(accountId)
    expect(receipt.policy).toBe('hub-adult-namespace-v3')
    expect(receipt.retained.general_moderation_outbox).toBe(1)
    expect(receipt.retained.hub_child_operational_records).toBe(2)
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({
      state: 'review_required',
      reason: 'unresolved_data',
    })
    const rows = await db.execute(
      sql`select id from hub.general_moderation_outbox where subject->>'subjectId'=${accountId}`,
    )
    expect(rows.length).toBe(2)
    expect(await purge(accountId, receipt.operationId)).toEqual(receipt)
  })
  test('apaga só reações e vistos adultos tipados; conserva criança e legado ambíguo', async () => {
    const accountId = randomUUID(),
      db = connection.db,
      spaceId = randomUUID(),
      channelId = randomUUID(),
      now = new Date(at).toISOString()
    await db.execute(
      sql`insert into hub.spaces (id,slug,name,audience,access_config,created_at,updated_at) values (${spaceId}::uuid,${spaceId},'QA','kids','{"visibility":"public","courses":[],"roles":[]}'::jsonb,${now}::timestamptz,${now}::timestamptz)`,
    )
    await db.execute(
      sql`insert into hub.channels (id,space_id,slug,name,created_at,updated_at) values (${channelId}::uuid,${spaceId}::uuid,${channelId},'QA',${now}::timestamptz,${now}::timestamptz)`,
    )
    for (const kind of ['adult_account', 'learner_profile', null] as const) {
      await db.execute(sql`insert into hub.reactions (id,target_type,target_id,user_id,subject_kind,creator_account_snapshot_id,subject_created_at,emoji,created_at)
        values (${randomUUID()}::uuid,'thread',${randomUUID()}::uuid,${accountId}::uuid,${kind},${kind ? accountId : null}::uuid,${kind === 'learner_profile' ? '2026-01-01T00:00:00.000000Z' : null},'👍',${new Date(at).toISOString()}::timestamptz)`)
      const creator = kind ? accountId : null,
        generation = kind === 'learner_profile' ? '2026-01-01T00:00:00.000000Z' : null
      await db.execute(sql`insert into hub.read_state (id,user_id,subject_kind,creator_account_snapshot_id,subject_created_at,channel_id,last_seen_at,updated_at)
        values (${randomUUID()}::uuid,${accountId}::uuid,${kind},${creator}::uuid,${generation},${channelId}::uuid,${now}::timestamptz,${now}::timestamptz)`)
      await db.execute(sql`insert into hub.mutes_bans (id,user_id,subject_kind,creator_account_snapshot_id,subject_created_at,space_id,kind,created_by,created_at)
        values (${randomUUID()}::uuid,${accountId}::uuid,${kind},${creator}::uuid,${generation},${spaceId}::uuid,'mute',${randomUUID()}::uuid,${now}::timestamptz)`)
      if (kind)
        await db.execute(sql`insert into hub.general_moderation_seen (subject_kind,subject_id,creator_account_snapshot_id,subject_created_at,seen_at)
        values (${kind},${accountId}::uuid,${accountId}::uuid,${kind === 'learner_profile' ? '2026-01-01T00:00:00.000000Z' : null},${new Date(at).toISOString()}::timestamptz)`)
    }
    const receipt = await purge(accountId)
    expect(receipt.deleted.native_reactions).toBe(1)
    expect(receipt.deleted.native_read_state).toBe(1)
    expect(receipt.deleted.native_mutes_bans).toBe(1)
    expect(receipt.deleted.general_moderation_seen).toBe(1)
    expect(receipt.retained.ambiguous_reactions).toBe(1)
    expect(receipt.retained.ambiguous_read_state).toBe(1)
    expect(receipt.retained.ambiguous_mutes_bans).toBe(1)
    expect(receipt.retained.hub_child_operational_records).toBe(4)
    const rows = await db.execute(
      sql`select subject_kind from hub.reactions where user_id=${accountId}::uuid`,
    )
    expect(rows.length).toBe(2)
    expect(rows.some((row) => row.subject_kind === 'learner_profile')).toBe(true)
    expect(rows.some((row) => row.subject_kind === null)).toBe(true)
  })
})
