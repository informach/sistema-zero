import { afterAll, beforeAll, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { PublicationBinding } from '@sistemazero/core/multiplayer'
import { assertDisposableEnvironment } from '../../../../scripts/multiplayer/test-env'
import { createDbConnection } from '../../../members/src/infrastructure/persistence/drizzle/db'
import { projectStudioHosting } from '../../../members/src/infrastructure/persistence/drizzle/studio-hosting-policy.repository'
import { sql } from '../../../members/tests/drizzle-operators'
import { applyMembersHistory } from '../helpers/members-history'
import { createMultiplayerRig } from '../helpers/rig'
import { sqlRejection } from '../helpers/sql-error'

let rig: Awaited<ReturnType<typeof createMultiplayerRig>>,
  connection: ReturnType<typeof createDbConnection>
beforeAll(async () => {
  rig = await createMultiplayerRig()
  try {
    await applyMembersHistory(rig.db.sql)
    connection = createDbConnection(assertDisposableEnvironment(process.env).databaseUrl, {
      max: 3,
    })
    await rig.db.sql.unsafe(`create function members.test_projection_outbox_failure() returns trigger language plpgsql as $$
      begin
        if NEW.aggregate_id::text = current_setting('mp.test.fail_outbox_profile',true) then
          raise exception 'Controlled projection outbox failure' using errcode='23514',constraint='test_projection_outbox_failure';
        end if;
        return NEW;
      end; $$;
      create trigger test_projection_outbox_failure before insert on members.hosting_outbox
      for each row execute function members.test_projection_outbox_failure();`)
  } catch (error) {
    await connection?.close()
    await rig.dispose()
    throw error
  }
}, 60_000)
afterAll(async () => {
  try {
    await connection?.close()
  } finally {
    await rig?.dispose()
  }
})

async function source() {
  const binding: PublicationBinding = {
    publicationId: randomUUID(),
    revision: 'a'.repeat(64),
    accountId: randomUUID(),
    profileId: randomUUID(),
    audience: 'kids',
    ownershipVersion: 1,
    space: { kind: 'public', id: null },
  }
  // Controlled normalized facts: this test proves transaction composition, not financial authority.
  for (const capability of ['single-player', 'multiplayer'])
    await rig.db.sql`
    insert into members.studio_hosting_intervals(id,account_id,profile_id,source_kind,source_id,source_version,
      capability,starts_at,ends_at,status,evidence_hash,created_at)
    values(${randomUUID()},${binding.accountId},${binding.profileId},'manual',${randomUUID()},1,${capability},
      '2026-11-01T00:00:00Z','2026-12-01T00:00:00Z','confirmed',${'b'.repeat(64)},now())`
  return binding
}
const clock = () => new Date('2026-11-30T12:00:00.000Z')

test('projection, rights epoch, outbox and the caller receipt roll back and retry in one actual transaction', async () => {
  const binding = await source(),
    eventId = randomUUID()
  const apply = (fail: boolean) =>
    connection.db.transaction(async (tx) => {
      await tx.execute(sql`insert into members.hosting_inbox(event_id,source,aggregate_id,source_version,payload_hash,received_at)
      values(${eventId},'test.projection-transaction',${binding.profileId},1,${'c'.repeat(64)},now())`)
      const decisions = await projectStudioHosting(tx, binding, clock)
      if (fail) throw new Error('Controlled failure after projection')
      await tx.execute(
        sql`update members.hosting_inbox set outcome='applied',processed_at=now() where event_id=${eventId}`,
      )
      return decisions
    })
  let rejected: unknown
  try {
    await apply(true)
  } catch (error) {
    rejected = error
  }
  expect(rejected instanceof Error ? rejected.message : null).toBe(
    'Controlled failure after projection',
  )
  expect(
    await rig.db
      .sql`select profile_id from members.studio_hosting_projection where profile_id=${binding.profileId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId}`,
  ).toHaveLength(0)
  expect(
    await rig.db.sql`select event_id from members.hosting_inbox where event_id=${eventId}`,
  ).toHaveLength(0)
  const accepted = await apply(false)
  expect(accepted.multiplayer.allowed).toBe(true)
  expect(accepted.multiplayer.rightsEpoch).toBe(1)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId}`,
  ).toHaveLength(1)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_inbox where event_id=${eventId} and outcome='applied'`,
  ).toHaveLength(1)
})

test('failure in the actual outbox insert cannot leave a new projection or receipt committed', async () => {
  const binding = await source(),
    eventId = randomUUID()
  const rejected = await sqlRejection(
    connection.db.transaction(async (tx) => {
      await tx.execute(
        sql`select set_config('mp.test.fail_outbox_profile',${binding.profileId},true)`,
      )
      await tx.execute(sql`insert into members.hosting_inbox(event_id,source,aggregate_id,source_version,payload_hash,received_at)
      values(${eventId},'test.projection-transaction',${binding.profileId},1,${'c'.repeat(64)},now())`)
      await projectStudioHosting(tx, binding, clock)
    }),
  )
  expect(rejected.constraint).toBe('test_projection_outbox_failure')
  expect(
    await rig.db
      .sql`select profile_id from members.studio_hosting_projection where profile_id=${binding.profileId}`,
  ).toHaveLength(0)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId}`,
  ).toHaveLength(0)
  expect(
    await rig.db.sql`select event_id from members.hosting_inbox where event_id=${eventId}`,
  ).toHaveLength(0)
  expect(
    (await connection.db.transaction((tx) => projectStudioHosting(tx, binding, clock))).multiplayer
      .allowed,
  ).toBe(true)
})

test('reprojecting unchanged facts within a caller transaction preserves its epoch and emits no duplicate event', async () => {
  const binding = await source()
  const first = await connection.db.transaction((tx) => projectStudioHosting(tx, binding, clock))
  const second = await connection.db.transaction((tx) => projectStudioHosting(tx, binding, clock))
  expect(second.multiplayer.rightsEpoch).toBe(first.multiplayer.rightsEpoch)
  expect(
    await rig.db
      .sql`select event_id from members.hosting_outbox where aggregate_id=${binding.profileId}`,
  ).toHaveLength(1)
})
