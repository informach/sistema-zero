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
  test('v4: o conteúdo do adulto sai ou fica no lugar sem texto e sem autor; o da criança de UUID igual fica', async () => {
    const A = randomUUID(),
      other = randomUUID(),
      db = connection.db,
      now = new Date(at - 60_000).toISOString(),
      space = randomUUID(),
      channel = randomUUID()
    await db.execute(
      sql`insert into hub.spaces (id,slug,name,audience,access_config,created_at,updated_at) values (${space}::uuid,${space},'Espaço','adult','{"visibility":"public","courses":[],"roles":[]}'::jsonb,${now}::timestamptz,${now}::timestamptz)`,
    )
    await db.execute(
      sql`insert into hub.channels (id,space_id,slug,name,created_at,updated_at) values (${channel}::uuid,${space}::uuid,${channel},'Canal',${now}::timestamptz,${now}::timestamptz)`,
    )
    const thread = async (author: string) => {
      const id = randomUUID()
      await db.execute(
        sql`insert into hub.threads (id,channel_id,author_id,title,slug,body,last_activity_at,created_at) values (${id}::uuid,${channel}::uuid,${author}::uuid,'Título do adulto',${id},'Texto privado',${now}::timestamptz,${now}::timestamptz)`,
      )
      return id
    }
    const comment = async (threadId: string, author: string, replyTo: string | null = null) => {
      const id = randomUUID()
      await db.execute(
        sql`insert into hub.comments (id,thread_id,author_id,body,reply_to_id,created_at) values (${id}::uuid,${threadId}::uuid,${author}::uuid,'Comentário privado',${replyTo}::uuid,${now}::timestamptz)`,
      )
      return id
    }
    const bind = (kind: string, target: string, subjectKind: 'adult_account' | 'learner_profile') =>
      db.execute(sql`insert into hub.general_content_subjects (target_kind,target_id,subject_kind,subject_id,creator_account_snapshot_id,subject_created_at,subject_hash,accepted_at)
        values (${kind},${target}::uuid,${subjectKind},${A}::uuid,${A}::uuid,${subjectKind === 'adult_account' ? null : '2026-01-01T00:00:00.000000Z'},${'c'.repeat(64)},${now}::timestamptz)`)
    const alone = await thread(A),
      replied = await thread(A),
      othersThread = await thread(other),
      childThread = await thread(A)
    await bind('thread', alone, 'adult_account')
    await bind('thread', replied, 'adult_account')
    await bind('thread', childThread, 'learner_profile')
    const otherReply = await comment(replied, other)
    const lonely = await comment(othersThread, A),
      answered = await comment(othersThread, A)
    await comment(othersThread, other, answered)
    await bind('comment', lonely, 'adult_account')
    await bind('comment', answered, 'adult_account')
    const attachment = randomUUID()
    await db.execute(sql`insert into hub.attachments (id,owner_id,thread_id,kind,storage_ref,mime,size_bytes,original_name,status,created_at)
      values (${attachment}::uuid,${A}::uuid,${replied}::uuid,'image',${`r2ugc:hub/${A}/${attachment}.png`},'image/png',10,'foto.png','ready',${now}::timestamptz)`)
    await bind('attachment', attachment, 'adult_account')

    const receipt = await purge(A)
    expect(receipt.deleted).toMatchObject({
      native_threads: 1,
      native_threads_redacted: 1,
      native_comments: 1,
      native_comments_redacted: 1,
      native_attachments: 1,
      queued_attachments: 1,
    })
    for (const key of ['native_threads', 'native_comments', 'native_attachments'])
      expect({ key, n: receipt.retained[key] }).toEqual({ key, n: 0 })
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
    const left = await db.execute<{ id: string; title: string; body: string; author_id: string }>(
      sql`select id,title,body,author_id from hub.threads where channel_id=${channel}::uuid order by id`,
    )
    expect(left.map((row) => row.id).sort()).toEqual([replied, othersThread, childThread].sort())
    const kept = left.find((row) => row.id === replied)
    expect(kept).toMatchObject({ title: 'Conteúdo removido', body: '' })
    expect(kept?.author_id).not.toBe(A)
    expect(left.find((row) => row.id === childThread)).toMatchObject({ author_id: A })
    const notes = await db.execute<{ id: string; body: string }>(
      sql`select id,body from hub.comments where thread_id in (${replied}::uuid, ${othersThread}::uuid) order by id`,
    )
    expect(notes.map((row) => row.id)).not.toContain(lonely)
    expect(notes.find((row) => row.id === answered)?.body).toBe('')
    expect(notes.find((row) => row.id === otherReply)?.body).toBe('Comentário privado')
    const queue = await db.execute<{ storage_key: string }>(
      sql`select storage_key from hub.attachment_object_cleanups where storage_key=${`hub/${A}/${attachment}.png`}`,
    )
    expect(queue).toHaveLength(1)
  }, 30_000)

  test('v4: aviso de moderação pendente do adulto fica como registro da equipe; criança com mesmo UUID não pertence ao adulto', async () => {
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
    expect(receipt.policy).toBe('hub-adult-namespace-v4')
    expect(receipt.retained.general_moderation_outbox).toBe(1)
    expect(receipt.retained.hub_child_operational_records).toBe(2)
    expect(qualifyAdultRemovalPeerDestination(receipt)).toEqual({ state: 'qualified' })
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
