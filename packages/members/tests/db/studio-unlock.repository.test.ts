import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleStudioUnlockRepository } from '../../src/infrastructure/persistence/drizzle/studio-unlock.repository'
import { prepareTestDatabase } from './test-database'

/**
 * O snapshot dos blocos conquistados é o que cumpre a regra "bloco liberado NÃO é
 * revogado". O `saveGrants` faz um UPSERT com `excluded.blocks` — SQL cru que o fake
 * in-memory não alcança: lá o método é uma reimplementação em memória, então uma
 * divergência (alvo do ON CONFLICT errado, `excluded` que não resolve, jsonb que volta
 * como string) passaria batida por toda a suíte e só apareceria em produção, na forma
 * mais cara possível: a criança perdendo ferramenta.
 *
 * Aqui roda o SQL de verdade contra Postgres.
 */

const testDatabaseUrl = await prepareTestDatabase()
if (!testDatabaseUrl) {
  console.warn('[tests/db] Postgres indisponível (porta 5433?) — teste do snapshot PULADO.')
}

describe.skipIf(!testDatabaseUrl)('DrizzleStudioUnlockRepository (SQL real)', () => {
  let conn: DbConnection
  let repo: DrizzleStudioUnlockRepository
  const userId = randomUUID()
  const courseA = randomUUID()
  const courseB = randomUUID()

  beforeAll(async () => {
    conn = createDbConnection(testDatabaseUrl as string)
    await conn.sql`create schema if not exists members`
    await conn.sql.unsafe(`create table if not exists members.canonical_learner_profiles (
      profile_id uuid primary key, creator_account_snapshot_id uuid, origin_institution_id uuid,
      origin_registration_id uuid, origin_auth_created_at timestamptz(6), institution_origin_sha256 varchar(64),
      created_at timestamptz not null, deleted_at timestamptz
    )`)
    await conn.sql.unsafe(
      'create table if not exists members.account_deletion_fences (account_id uuid primary key, deleted_at timestamptz not null)',
    )
    await conn.sql.unsafe(
      'create table if not exists members.learner_profile_erasure_fences (profile_id uuid primary key, operation_id uuid not null, fenced_at timestamptz not null)',
    )
    // `audience` é enum no schema real; texto basta — o que se testa é o UPSERT.
    await conn.sql.unsafe(`create table if not exists members.studio_block_grants (
      id uuid primary key,
      user_id uuid not null,
      audience text not null default 'kids',
      course_id uuid,
      source_band text,
      source_version integer not null default 1,
      blocks jsonb not null,
      granted_at timestamptz not null
    )`)
    await conn.sql.unsafe(`create unique index if not exists studio_block_grants_user_course_uq
      on members.studio_block_grants (user_id, audience, course_id)`)
    await conn.sql.unsafe(
      'alter table members.studio_block_grants alter column course_id drop not null',
    )
    await conn.sql.unsafe(
      'alter table members.studio_block_grants add column if not exists source_band text',
    )
    await conn.sql.unsafe(
      'alter table members.studio_block_grants add column if not exists source_version integer not null default 1',
    )
    await conn.sql.unsafe(
      'create unique index if not exists studio_block_grants_user_band_version_uq on members.studio_block_grants (user_id, audience, source_band, source_version)',
    )
    repo = new DrizzleStudioUnlockRepository(conn.db)
  })

  afterAll(async () => {
    await conn?.close?.()
  })

  beforeEach(async () => {
    await conn.sql.unsafe('truncate table members.studio_block_grants')
  })

  test('grava e lê os blocos de um curso', async () => {
    await repo.saveGrants(userId, 'kids', [{ courseId: courseA, blocks: ['sz_a', 'sz_b'] }])
    expect(await repo.listGrants(userId, 'kids')).toEqual([
      { courseId: courseA, blocks: ['sz_a', 'sz_b'] },
    ])
  })

  test('⭐ o UPSERT amplia a linha existente (não duplica nem estoura o índice)', async () => {
    await repo.saveGrants(userId, 'kids', [{ courseId: courseA, blocks: ['sz_a'] }])
    await repo.saveGrants(userId, 'kids', [{ courseId: courseA, blocks: ['sz_a', 'sz_b'] }])
    const grants = await repo.listGrants(userId, 'kids')
    expect(grants).toHaveLength(1)
    expect(grants[0]?.blocks).toEqual(['sz_a', 'sz_b'])
  })

  test('um escritor atrasado não remove bloco já persistido por outra requisição', async () => {
    await repo.saveGrants(userId, 'kids', [{ courseId: courseA, blocks: ['sz_a', 'sz_b'] }])

    // Esta requisição leu o snapshot quando ele ainda continha só `sz_a` e tenta
    // gravar a união antiga com a sua novidade `sz_c`.
    await repo.saveGrants(userId, 'kids', [{ courseId: courseA, blocks: ['sz_a', 'sz_c'] }])

    expect(await repo.listGrants(userId, 'kids')).toEqual([
      { courseId: courseA, blocks: ['sz_a', 'sz_b', 'sz_c'] },
    ])
  })

  test('grava vários cursos numa ida', async () => {
    await repo.saveGrants(userId, 'kids', [
      { courseId: courseA, blocks: ['sz_a'] },
      { courseId: courseB, blocks: ['sz_b'] },
    ])
    const grants = await repo.listGrants(userId, 'kids')
    expect(grants).toHaveLength(2)
    expect(grants.map((g) => g.courseId).sort()).toEqual([courseA, courseB].sort())
  })

  test('lista vazia é no-op (não explode no INSERT sem valores)', async () => {
    await repo.saveGrants(userId, 'kids', [])
    expect(await repo.listGrants(userId, 'kids')).toEqual([])
  })

  test('segrega por aluno e por vitrine', async () => {
    const outro = randomUUID()
    await repo.saveGrants(userId, 'kids', [{ courseId: courseA, blocks: ['sz_a'] }])
    await repo.saveGrants(outro, 'kids', [{ courseId: courseA, blocks: ['sz_x'] }])
    await repo.saveGrants(userId, 'adult', [{ courseId: courseA, blocks: ['sz_y'] }])
    expect(await repo.listGrants(userId, 'kids')).toEqual([{ courseId: courseA, blocks: ['sz_a'] }])
    expect(await repo.listGrants(outro, 'kids')).toEqual([{ courseId: courseA, blocks: ['sz_x'] }])
    expect(await repo.listGrants(userId, 'adult')).toEqual([
      { courseId: courseA, blocks: ['sz_y'] },
    ])
  })

  test('o jsonb volta como ARRAY, não como string', async () => {
    await repo.saveGrants(userId, 'kids', [{ courseId: courseA, blocks: ['sz_a'] }])
    const [grant] = await repo.listGrants(userId, 'kids')
    expect(Array.isArray(grant?.blocks)).toBe(true)
  })

  test('faixa e curso compartilham a tabela sem curso fictício ou perda por concorrência', async () => {
    const owner = { userId, accountId: randomUUID() }
    await repo.saveGrants(userId, 'kids', [{ courseId: courseA, blocks: ['shared', 'course'] }])
    await repo.freezeBandGrants(owner, 'kids', [
      { band: 'faisca', version: 1, blocks: ['shared', 'initial'] },
    ])
    const [first] =
      await conn.sql`select granted_at from members.studio_block_grants where source_band = 'faisca' and user_id = ${userId}`
    await Promise.all([
      repo.freezeBandGrants(owner, 'kids', [
        { band: 'faisca', version: 1, blocks: ['shared', 'a'] },
      ]),
      repo.freezeBandGrants(owner, 'kids', [
        { band: 'faisca', version: 1, blocks: ['shared', 'b'] },
      ]),
    ])
    expect(await repo.listGrants(userId, 'kids')).toEqual([
      { courseId: courseA, blocks: ['shared', 'course'] },
    ])
    const bands = await repo.listBandGrants(userId, 'kids')
    expect(bands).toHaveLength(1)
    expect(bands[0]?.blocks.toSorted()).toEqual(['a', 'b', 'initial', 'shared'])
    const [last] =
      await conn.sql`select course_id,granted_at from members.studio_block_grants where source_band = 'faisca' and user_id = ${userId}`
    expect(last?.course_id).toBeNull()
    expect(last?.granted_at).toEqual(first?.granted_at)
    await repo.freezeBandGrants(owner, 'kids', [
      { band: 'construtor', version: 1, blocks: ['later'] },
    ])
    expect(await repo.listBandGrants(userId, 'kids')).toHaveLength(2)
    expect(await repo.listBandGrants(randomUUID(), 'kids')).toEqual([])
    expect(await repo.listBandGrants(userId, 'adult')).toEqual([])
  })

  test('cerca do perfil recusa uma concessão atrasada depois da exclusão', async () => {
    const profileId = randomUUID(),
      accountId = randomUUID()
    await conn.sql`insert into members.canonical_learner_profiles(profile_id,creator_account_snapshot_id,created_at,deleted_at) values (${profileId},${accountId},now(),now())`
    await expect(
      repo.freezeBandGrants({ userId: profileId, accountId }, 'kids', [
        { band: 'faisca', version: 1, blocks: ['a'] },
      ]),
    ).rejects.toThrow('excluído')
    expect(await repo.listBandGrants(profileId, 'kids')).toEqual([])
    await conn.sql`delete from members.canonical_learner_profiles where profile_id=${profileId}`
  })
})
