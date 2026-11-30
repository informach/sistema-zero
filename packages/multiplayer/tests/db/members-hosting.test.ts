import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { applyMembersHistory, REVIEWED_MEMBERS_MIGRATION_COUNT } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

test('a expansão de Members preserva dados antigos, reaplica e recusa intervalos inválidos', async () => {
  const rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql, true)
    const sql = rig.db.sql,
      course = randomUUID(),
      profile = randomUUID(),
      account = randomUUID()
    await sql`insert into members.courses(id,slug,title,created_at,updated_at) values (${course},${`legacy-${course}`},'Curso preservado',now(),now())`
    const before =
      await sql`select row_to_json(c) as value from members.courses c where id=${course}`
    await applyMembersHistory(sql)
    await applyMembersHistory(sql)
    const after =
      await sql`select row_to_json(c) as value from members.courses c where id=${course}`
    expect(after[0]?.value).toEqual(before[0]?.value)
    const insert = (ends: string, capability = 'multiplayer') =>
      sql`insert into members.studio_hosting_intervals(id,account_id,profile_id,source_kind,source_id,source_version,capability,starts_at,ends_at,status,evidence_hash,created_at) values (${randomUUID()},${account},${profile},'purchase','payment-1',1,${capability},'2027-01-01T00:00:00Z',${ends},'confirmed',${'a'.repeat(64)},now())`
    await insert('2027-07-01T00:00:00Z')
    expect(await sqlRejection(insert('2027-01-01T00:00:00Z', 'single-player'))).toEqual({
      code: '23514',
      constraint: 'studio_hosting_interval_dates',
    })
    expect(await sqlRejection(insert('2027-07-01T00:00:00Z'))).toEqual({
      code: '23505',
      constraint: 'studio_hosting_interval_source_uq',
    })
    const counts = await sql<
      { count: number }[]
    >`select count(*)::integer as count from drizzle.members_migrations`
    expect(counts[0]?.count).toBe(REVIEWED_MEMBERS_MIGRATION_COUNT)
  } finally {
    await rig.dispose()
  }
}, 60_000)

test('projeção em exclusão não autoriza jogo e inbox exige resultado explícito', async () => {
  const rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    const sql = rig.db.sql,
      profile = randomUUID(),
      account = randomUUID(),
      event = randomUUID()
    expect(
      await sqlRejection(
        sql`insert into members.studio_hosting_projection(profile_id,account_id,policy_version,rights_epoch,single_player_allowed,multiplayer_allowed,recheck_at,interval_ids,projection_hash,deletion_fenced_at,updated_at) values (${profile},${account},1,1,false,true,now(),'{}',${'a'.repeat(64)},now(),now())`,
      ),
    ).toEqual({ code: '23514', constraint: 'studio_hosting_projection_fence' })
    await sql`insert into members.hosting_inbox(event_id,source,aggregate_id,source_version,payload_hash,received_at) values (${event},'payments','purchase-1',1,${'a'.repeat(64)},now())`
    expect(
      await sqlRejection(
        sql`update members.hosting_inbox set processed_at=now() where event_id=${event}`,
      ),
    ).toEqual({ code: '23514', constraint: 'hosting_inbox_outcome' })
    await sql`update members.hosting_inbox set processed_at=now(),outcome='obsolete' where event_id=${event}`
    const rows = await sql<
      { outcome: string }[]
    >`select outcome from members.hosting_inbox where event_id=${event}`
    expect(rows[0]?.outcome).toBe('obsolete')
  } finally {
    await rig.dispose()
  }
}, 60_000)
