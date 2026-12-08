import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { ProfileMergeChangedError } from '../../src/domain/profile-merge/errors'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleProfileMergeHubRepository } from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'
import { DrizzleSchoolWallRepository } from '../../src/infrastructure/persistence/drizzle/school-wall.repository'

/**
 * Lote M do Sistema Zero Escola no PostgreSQL real: o par Hub da junção. Os jogos do mural da
 * escola vão de S para F com a revisão, a impressão digital, a situação e a decisão da professora;
 * o jogo vivo no mesmo bloco nos dois é um item ("Escola" troca, "Família" deixa em S); repetir
 * devolve o recibo; a volta devolve tudo a S. Banco local descartável (`TEST_DATABASE_URL`).
 */
const databaseUrl = process.env.TEST_DATABASE_URL
const MIGRATIONS = path.join(
  import.meta.dir,
  '../../src/infrastructure/persistence/drizzle/migrations',
)
const FP = `v2:${'a'.repeat(64)}`

describe.skipIf(!databaseUrl)('a junção no mural da escola (PostgreSQL)', () => {
  let connection: DbConnection
  let walls: DrizzleSchoolWallRepository
  let clock = Date.parse('2026-12-08T12:00:00.000Z')
  const now = () => {
    clock += 1_000
    return new Date(clock)
  }
  const school = randomUUID()
  const klass = randomUUID()
  const lesson = randomUUID()
  const teacher = randomUUID()
  const target = {
    creatorAccountId: randomUUID(),
    familyId: null,
    createdAt: '2025-02-03T04:05:06.123456Z',
  }

  beforeAll(async () => {
    const url = new URL(databaseUrl as string)
    if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname))
      throw new Error('Use a dedicated loopback test database')
    connection = createDbConnection(databaseUrl as string, { max: 4 })
    await migrate(connection.db, {
      migrationsFolder: MIGRATIONS,
      migrationsTable: 'hub_migrations',
      migrationsSchema: 'drizzle',
    })
    walls = new DrizzleSchoolWallRepository(connection.db)
  }, 60_000)
  afterAll(async () => {
    if (!connection) return
    await connection.sql`delete from hub.school_wall_posts where institution_id = ${school}`
    await connection.close()
  })

  async function post(profileId: string, blockId: string, approve: boolean) {
    const submitted = await walls.submit({
      id: randomUUID(),
      institutionId: school,
      profileId,
      classId: klass,
      lessonId: lesson,
      blockId,
      revision: 1,
      contentFingerprint: FP,
      title: 'O farol que pisca',
      requestId: randomUUID(),
      now: now(),
    })
    if (!approve) return submitted.post.id
    await walls.decide({
      institutionId: school,
      postId: submitted.post.id,
      authors: [profileId],
      decision: 'aprovar',
      revision: 1,
      contentFingerprint: FP,
      reason: null,
      actor: { accountId: teacher, role: 'professor' },
      now: now(),
    } as Parameters<DrizzleSchoolWallRepository['decide']>[0])
    return submitted.post.id
  }

  async function ownerOf(id: string) {
    const [row] = await connection.sql<
      { profile_id: string; status: string; decided_by_account_id: string | null }[]
    >`
      select profile_id, status, decided_by_account_id from hub.school_wall_posts where id = ${id}`
    return row
  }

  test('os jogos vão para F com a decisão; a colisão segue a escolha; a volta devolve', async () => {
    const S = randomUUID(),
      F = randomUUID()
    const pair = { sourceProfileId: S, targetProfileId: F }
    const alone = await post(S, randomUUID(), true)
    const sharedBlock = randomUUID()
    const schoolShared = await post(S, sharedBlock, true)
    const familyShared = await post(F, sharedBlock, false)
    const otherBlock = randomUUID()
    const schoolOther = await post(S, otherBlock, false)
    await post(F, otherBlock, true)

    const repository = new DrizzleProfileMergeHubRepository(connection.db, now)
    const runId = randomUUID()
    const preview = await repository.preview(runId, pair)
    expect(preview.items.map((item) => item.key).sort()).toEqual(
      [`hub:wall_post:${school}.${sharedBlock}`, `hub:wall_post:${school}.${otherBlock}`].sort(),
    )
    expect(preview.moves.school_wall_posts).toBe(1)

    const apply = {
      purpose: 'profile_merge_peer_v1' as const,
      action: 'apply' as const,
      peer: 'hub' as const,
      runId,
      pair,
      consentHash: 'c'.repeat(64),
      inventoryHash: preview.inventoryHash,
      choices: {
        [`hub:wall_post:${school}.${sharedBlock}`]: 'school' as const,
        [`hub:wall_post:${school}.${otherBlock}`]: 'family' as const,
      },
    }
    const wrong = await repository
      .apply({ ...apply, inventoryHash: 'f'.repeat(64) }, target)
      .catch((error) => error)
    expect(wrong).toBeInstanceOf(ProfileMergeChangedError)

    const receipt = await repository.apply(apply, target)
    expect(receipt.moved.school_wall_posts).toBe(2)
    expect(receipt.swapped.school_wall_posts).toBe(1)
    // O jogo sozinho: em F, aprovado, com a decisão da professora.
    expect(await ownerOf(alone)).toEqual({
      profile_id: F,
      status: 'aprovado',
      decided_by_account_id: teacher,
    })
    // A escolha "Escola": o de S foi para F e o de F foi para S, cada um com a situação dele.
    expect((await ownerOf(schoolShared))?.profile_id).toBe(F)
    expect(await ownerOf(familyShared)).toMatchObject({ profile_id: S, status: 'esperando' })
    // A escolha "Família": o de S ficou em S.
    expect((await ownerOf(schoolOther))?.profile_id).toBe(S)

    const replay = await repository.apply(apply, target)
    expect(replay.replay).toBe(true)

    const back = await repository.revert({
      purpose: 'profile_merge_peer_v1',
      action: 'revert',
      peer: 'hub',
      runId,
      pair,
      consentHash: 'c'.repeat(64),
    })
    expect(back.moved.school_wall_posts).toBe(3)
    expect(await ownerOf(alone)).toEqual({
      profile_id: S,
      status: 'aprovado',
      decided_by_account_id: teacher,
    })
    expect(await ownerOf(schoolShared)).toMatchObject({ profile_id: S, status: 'aprovado' })
    expect(await ownerOf(familyShared)).toMatchObject({ profile_id: F, status: 'esperando' })
  }, 60_000)
})
