/** PostgreSQL real: old writers cannot adopt a School profile, even with an older MVCC snapshot. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { InstitutionalLearnerStorageIdentitySchema } from '@sistemazero/core/learning-identity'
import postgres from 'postgres'
import { institutionalProfileProvenance } from '../../src/infrastructure/persistence/drizzle/institutional-profile-provenance'
import { canonicalLearnerProfiles } from '../../src/infrastructure/persistence/drizzle/schema'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const birth = '2026-12-05T12:00:00.123456Z'
const rejected = (work: PromiseLike<unknown>) =>
  Promise.resolve(work).then(
    () => false,
    () => true,
  )

describe.skipIf(!accessRightsDatabaseUrl)('cerca física dos seis gravadores V1', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  const identity = (profileId = randomUUID()) =>
    InstitutionalLearnerStorageIdentitySchema.parse({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution',
        institutionId: randomUUID(),
        registrationId: randomUUID(),
      },
    })
  const admit = (profileId = randomUUID()) => {
    const value = identity(profileId)
    return database.connection.db.insert(canonicalLearnerProfiles).values({
      profileId,
      creatorAccountSnapshotId: null,
      ...institutionalProfileProvenance(value, birth),
      createdAt: new Date(),
    })
  }
  // Every INSERT is also run for an adult with the same UUID, proving rejection is not a broken fixture.
  const writers = [
    (id: string, audience: string) =>
      database.connection
        .sql`insert into members.creations(id,user_id,account_id,audience,tool,item_id,name,kind,item_updated_at,created_at,synced_at) values(${randomUUID()},${id},${randomUUID()},${audience},'studio',${randomUUID()},'QA','project',now(),now(),now())`,
    (id: string, audience: string) =>
      database.connection
        .sql`insert into members.creation_inventory_floors(user_id,account_id,audience,tool,required_version) values(${id},${randomUUID()},${audience},'studio',1)`,
    (id: string, audience: string) =>
      database.connection.sql.begin(async (tx) => {
        await tx`select set_config('members.studio_sealed_writer','studio-sealed-v1',true)`
        return tx`insert into members.studio_sealed_heads(user_id,account_id,audience,item_id,generation) values(${id},${randomUUID()},${audience},${randomUUID()},${randomUUID()})`
      }),
    (id: string, audience: string) =>
      database.connection
        .sql`insert into members.studio_sealed_objects(id,user_id,account_id,audience,item_id,object_key,not_before) values(${randomUUID()},${id},${randomUUID()},${audience},${randomUUID()},${randomUUID()},now())`,
    (id: string, audience: string) =>
      database.connection
        .sql`insert into members.pinta_causal_units(user_id,account_id,audience,op_id,intent_hash,state,expires_at) values(${id},${randomUUID()},${audience},${randomUUID()},${'a'.repeat(64)},'collecting',now())`,
    (id: string, audience: string) =>
      database.connection
        .sql`insert into members.pinta_causal_objects(id,user_id,account_id,audience,item_id,object_key,requires_fence,not_before) values(${randomUUID()},${id},${randomUUID()},${audience},${randomUUID()},${randomUUID()},true,now())`,
  ]
  test('os seis escritores recusam Kids institucional e preservam o namespace adulto', async () => {
    const id = randomUUID()
    await admit(id)
    for (const write of writers) {
      expect(await rejected(write(id, 'kids'))).toBe(true)
      await write(id, 'adult')
    }
    const rows = await database.connection
      .sql`select origin from members.creation_profile_origins where profile_id=${id}`
    expect(rows[0]?.origin).toBe('institutional')
  })
  test('histórico V1 impede admitir a mesma identidade como escolar e o marcador não pode ser apagado', async () => {
    const id = randomUUID()
    await database.connection
      .sql`insert into members.creation_inventory_floors(user_id,account_id,audience,tool,required_version) values(${id},${randomUUID()},'kids','studio',1)`
    expect(await rejected(admit(id))).toBe(true)
    expect(
      await rejected(
        database.connection
          .sql`delete from members.creation_profile_origins where profile_id=${id}`,
      ),
    ).toBe(true)
    expect(
      await rejected(
        database.connection
          .sql`update members.creation_profile_origins set origin='institutional' where profile_id=${id}`,
      ),
    ).toBe(true)
    const rows = await database.connection
      .sql`select profile_id from members.canonical_learner_profiles where profile_id=${id}`
    expect(rows.length).toBe(0)
  })
  test('snapshot REPEATABLE READ anterior à admissão não permite um escritor V1 atrasado', async () => {
    const id = randomUUID()
    const oldWriter = postgres(database.url, { max: 1, onnotice() {} })
    try {
      let failure: unknown
      try {
        await oldWriter.begin('isolation level repeatable read', async (tx) => {
          // Establish an actual old snapshot; admission commits on the independent connection.
          const before =
            await tx`select profile_id from members.creation_profile_origins where profile_id=${id}`
          expect(before.length).toBe(0)
          await admit(id)
          await tx`insert into members.creation_inventory_floors(user_id,account_id,audience,tool,required_version) values(${id},${randomUUID()},'kids','studio',1)`
        })
      } catch (error) {
        failure = error
      }
      expect(failure).toMatchObject({ code: '40001' })
    } finally {
      await oldWriter.end({ timeout: 2 })
    }
    const rows = await database.connection
      .sql`select user_id from members.creation_inventory_floors where user_id=${id}`
    expect(rows.length).toBe(0)
  })
})
