import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
import {
  creationSubjectGenerations,
  learningCreations,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { sqlFailureMatches } from '../../src/infrastructure/persistence/drizzle/transient-sql-failure'
import { insertCreationSubjectGenerationFixture } from '../support/creation-subject-generation-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

async function failure(work: () => Promise<unknown>) {
  try {
    await work()
    return null
  } catch (error) {
    return error
  }
}
describe.skipIf(!accessRightsDatabaseUrl)('âncora SQL de geração factual das criações', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
  }, 60000)
  afterAll(async () => {
    await database?.close()
  })
  test('fresh222 mantém âncora vazia e seis stores recusam ausência de proveniência', async () => {
    const db = database.connection.db,
      id = randomUUID(),
      now = new Date()
    expect(await db.select().from(creationSubjectGenerations)).toEqual([])
    const [constraints] = await db.execute<{
      count: number
    }>(sql`select count(*)::int as count from pg_constraint
      where contype='f' and confrelid='members.creation_subject_generations'::regclass
      and conrelid in ('members.learning_creations'::regclass,
        'members.learning_creation_inventory_floors'::regclass,
        'members.learning_studio_sealed_heads'::regclass,
        'members.learning_studio_sealed_objects'::regclass,
        'members.learning_pinta_causal_units'::regclass,
        'members.learning_pinta_causal_objects'::regclass)`)
    expect(constraints?.count).toBe(6)
    const denied = await failure(() =>
      db.insert(learningCreations).values({
        id,
        subjectKind: 'adult_account',
        userId: id,
        accountId: id,
        audience: 'adult',
        tool: 'molda',
        itemId: 'sem-ancora',
        name: 'Não deve existir',
        kind: 'model',
        itemUpdatedAt: now,
        createdAt: now,
        syncedAt: now,
      }),
    )
    expect(sqlFailureMatches(denied, ['23503'])).toBe(true)
    expect(await db.select().from(creationSubjectGenerations)).toEqual([])
    expect(await db.select().from(learningCreations)).toEqual([])
  })
  test('223 conserva geraçãoUTC6 e namespaces iguais contra update válido, delete e truncate', async () => {
    const db = database.connection.db,
      shared = randomUUID(),
      acceptedAt = new Date(),
      birth = '2026-12-01T12:00:00.000001Z'
    await insertCreationSubjectGenerationFixture(db, {
      identity: { kind: 'adult_account', accountId: shared },
      authCreatedAtUTC6: birth,
      acceptedAt,
    })
    await insertCreationSubjectGenerationFixture(db, {
      identity: { kind: 'learner_profile', profileId: shared, creatorAccountSnapshotId: shared },
      authCreatedAtUTC6: '2026-12-01T12:00:00.000002Z',
      acceptedAt,
    })
    const update = await failure(() =>
      db.execute(sql`update members.creation_subject_generations set auth_created_at='2026-12-01T12:00:00.000003Z'::timestamptz,
      generation_hash=encode(sha256(convert_to(jsonb_build_array('creation-subject-generation-v1',subject_kind,subject_id,
        creator_account_snapshot_id,'2026-12-01T12:00:00.000003Z')::text,'UTF8')),'hex') where subject_id=${shared}::uuid`),
    )
    expect(sqlFailureMatches(update, ['23514'])).toBe(true)
    const removed = await failure(() =>
      db.execute(
        sql`delete from members.creation_subject_generations where subject_id=${shared}::uuid`,
      ),
    )
    expect(sqlFailureMatches(removed, ['23514'])).toBe(true)
    // Prova negativa dentro do GUID; não é teardown nem um bypass de FK/trigger.
    const truncate = await failure(() =>
      db.execute(sql`truncate table members.creation_subject_generations,
      members.learning_creations,members.learning_creation_inventory_floors,members.learning_studio_sealed_heads,
      members.learning_studio_sealed_objects,members.learning_pinta_causal_units,members.learning_pinta_causal_objects,members.learning_molda_objects,
      members.numbered_creation_intents,
      members.learning_pensa_bindings,members.learning_pensa_projects,members.learning_pensa_participants,
      members.learning_pensa_revisions,members.learning_pensa_drafts,members.learning_pensa_progress,
      members.learning_pensa_messages,members.learning_pensa_commands,members.learning_pensa_effects,
      members.learning_pensa_operations,members.learning_pensa_objects,members.learning_pensa_manifests,
      members.learning_pensa_manifest_objects,members.learning_pensa_checkpoints,
      members.learning_pensa_narrations,members.learning_pensa_cleanup_jobs`),
    )
    expect(sqlFailureMatches(truncate, ['23514'])).toBe(true)
    const rows = await db.execute<{ kind: string; birth: string }>(sql`select subject_kind as kind,
      to_char(auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth
      from members.creation_subject_generations where subject_id=${shared}::uuid order by subject_kind`)
    expect(Array.from(rows)).toEqual([
      { kind: 'adult_account', birth },
      { kind: 'learner_profile', birth: '2026-12-01T12:00:00.000002Z' },
    ])
  })
})
