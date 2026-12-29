import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import path from 'node:path'
import { eq, inArray } from 'drizzle-orm'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { ProfileMergeChangedError } from '../../src/domain/profile-merge/errors'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleProfileMergeHubRepository } from '../../src/infrastructure/persistence/drizzle/profile-merge.repository'
import {
  attachments,
  channels,
  comments,
  generalContentSubjects,
  spaces,
  threads,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleSchoolWallRepository } from '../../src/infrastructure/persistence/drizzle/school-wall.repository'

/**
 * Lote M do Sistema Zero Escola no PostgreSQL real: o par Hub da junção. Os jogos do mural da
 * escola vão de S para F com a revisão, a impressão digital, a situação e a decisão da professora;
 * o jogo vivo no mesmo bloco nos dois é um item ("Escola" troca, "Família" deixa em S); repetir
 * devolve o recibo (também em paralelo); a volta devolve tudo a S, por entidade. Os anexos ficam
 * com o dono deles (H8). Banco local descartável (`TEST_DATABASE_URL`).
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
  const ownedSpaces: string[] = []
  afterAll(async () => {
    if (!connection) return
    await connection.sql`delete from hub.school_wall_posts where institution_id = ${school}`
    if (ownedSpaces.length)
      await connection.db.delete(spaces).where(inArray(spaces.id, ownedSpaces))
    await connection.close()
  })

  const consentHash = 'c'.repeat(64)
  function applyOf(
    runId: string,
    pair: { sourceProfileId: string; targetProfileId: string },
    inventoryHash: string,
    choices: Record<string, 'school' | 'family'> = {},
  ) {
    return {
      purpose: 'profile_merge_peer_v1' as const,
      action: 'apply' as const,
      peer: 'hub' as const,
      runId,
      pair,
      consentHash,
      inventoryHash,
      choices,
    }
  }
  function revertOf(runId: string, pair: { sourceProfileId: string; targetProfileId: string }) {
    return {
      purpose: 'profile_merge_peer_v1' as const,
      action: 'revert' as const,
      peer: 'hub' as const,
      runId,
      pair,
      consentHash,
    }
  }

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
  test('o mesmo pedido em paralelo: um aplica, o outro devolve o recibo (aplicar e desfazer)', async () => {
    const S = randomUUID(),
      F = randomUUID()
    const pair = { sourceProfileId: S, targetProfileId: F }
    await post(S, randomUUID(), true)
    const repository = new DrizzleProfileMergeHubRepository(connection.db, now)
    const runId = randomUUID()
    const preview = await repository.preview(runId, pair)
    const apply = applyOf(runId, pair, preview.inventoryHash)
    const applied = await Promise.all([
      repository.apply(apply, target),
      repository.apply(apply, target),
    ])
    expect(applied.map((receipt) => receipt.replay).sort()).toEqual([false, true])
    expect(applied[0]?.receiptHash).toBe(applied[1]?.receiptHash as string)
    const reverted = await Promise.all([
      repository.revert(revertOf(runId, pair)),
      repository.revert(revertOf(runId, pair)),
    ])
    expect(reverted.map((receipt) => receipt.replay).sort()).toEqual([false, true])
    // Outro consentimento para a mesma junção continua recusado.
    const other = await repository
      .revert({ ...revertOf(runId, pair), consentHash: 'd'.repeat(64) })
      .catch((error) => error)
    expect(other).toBeInstanceOf(ProfileMergeChangedError)
  }, 60_000)

  async function seedAuthorship(S: string) {
    const at = now(),
      space = randomUUID(),
      channel = randomUUID()
    ownedSpaces.push(space)
    await connection.db.insert(spaces).values({
      id: space,
      slug: space,
      name: 'Mural',
      audience: 'kids',
      accessConfig: { visibility: 'public', courses: [], roles: [] },
      createdAt: at,
      updatedAt: at,
    })
    await connection.db.insert(channels).values({
      id: channel,
      spaceId: space,
      slug: channel,
      name: 'Canal',
      createdAt: at,
      updatedAt: at,
    })
    const edited = randomUUID(),
      taken = randomUUID(),
      comment = randomUUID(),
      attachment = randomUUID()
    const thread = (id: string) => ({
      id,
      channelId: channel,
      authorId: S,
      title: 'Meu jogo',
      slug: id,
      body: 'Olá',
      commentCount: 0,
      lastActivityAt: at,
      createdAt: at,
    })
    await connection.db.insert(threads).values([thread(edited), thread(taken)])
    await connection.db
      .insert(comments)
      .values({ id: comment, threadId: edited, authorId: S, body: 'Ficou legal', createdAt: at })
    await connection.db.insert(attachments).values({
      id: attachment,
      ownerId: S,
      kind: 'image',
      storageRef: `r2ugc:hub/${S}/${attachment}.png`,
      mime: 'image/png',
      sizeBytes: 10,
      originalName: 'desenho.png',
      createdAt: at,
    })
    const subject = (targetKind: 'thread' | 'comment' | 'attachment', targetId: string) => ({
      targetKind,
      targetId,
      subjectKind: 'learner_profile' as const,
      subjectId: S,
      creatorAccountSnapshotId: randomUUID(),
      subjectCreatedAt: '2024-05-06T07:08:09.123456Z',
      subjectHash: 'a'.repeat(64),
      acceptedAt: at,
    })
    await connection.db
      .insert(generalContentSubjects)
      .values([
        subject('thread', edited),
        subject('thread', taken),
        subject('comment', comment),
        subject('attachment', attachment),
      ])
    return { edited, taken, comment, attachment }
  }

  async function subjectOf(kind: 'thread' | 'comment' | 'attachment', id: string) {
    const [row] = await connection.db
      .select({
        subjectId: generalContentSubjects.subjectId,
        hash: generalContentSubjects.subjectHash,
      })
      .from(generalContentSubjects)
      .where(eq(generalContentSubjects.targetId, id))
    return row ? { kind, subjectId: row.subjectId, hash: row.hash } : null
  }
  async function authorOf(id: string) {
    const [row] = await connection.db
      .select({ authorId: threads.authorId, title: threads.title })
      .from(threads)
      .where(eq(threads.id, id))
    return row ? { authorId: row.authorId, title: row.title } : null
  }

  test('H8: tópico e comentário vão com o vínculo; o anexo fica com o dono; a volta é por entidade', async () => {
    const S = randomUUID(),
      F = randomUUID()
    const pair = { sourceProfileId: S, targetProfileId: F }
    const seeded = await seedAuthorship(S)
    const repository = new DrizzleProfileMergeHubRepository(connection.db, now)
    const runId = randomUUID()
    const preview = await repository.preview(runId, pair)
    expect(preview.moves).toMatchObject({ threads: 2, comments: 1, general_content_subjects: 3 })
    expect(preview.kept).toMatchObject({ attachments: 1 })
    await repository.apply(applyOf(runId, pair, preview.inventoryHash), target)
    expect((await authorOf(seeded.edited))?.authorId).toBe(F)
    expect((await subjectOf('comment', seeded.comment))?.subjectId).toBe(F)
    // O anexo e o vínculo dele ficam em S (o leitor do anexo exige o mesmo dono nos dois).
    expect((await subjectOf('attachment', seeded.attachment))?.subjectId).toBe(S)
    const [attachment] = await connection.db
      .select({ ownerId: attachments.ownerId })
      .from(attachments)
      .where(eq(attachments.id, seeded.attachment))
    expect(attachment?.ownerId).toBe(S)

    // Depois da junção: o título muda (não é dono) num tópico; no outro, o vínculo muda de dono.
    await connection.db
      .update(threads)
      .set({ title: 'Meu jogo novo', commentCount: 4 })
      .where(eq(threads.id, seeded.edited))
    await connection.db
      .update(generalContentSubjects)
      .set({ subjectHash: 'e'.repeat(64) })
      .where(eq(generalContentSubjects.targetId, seeded.taken))

    const back = await repository.revert(revertOf(runId, pair))
    // O tópico editado volta inteiro para S, com a edição; o outro fica inteiro em F (sem dividir).
    expect(await authorOf(seeded.edited)).toEqual({ authorId: S, title: 'Meu jogo novo' })
    expect((await subjectOf('thread', seeded.edited))?.subjectId).toBe(S)
    expect((await subjectOf('comment', seeded.comment))?.subjectId).toBe(S)
    expect((await authorOf(seeded.taken))?.authorId).toBe(F)
    expect(await subjectOf('thread', seeded.taken)).toEqual({
      kind: 'thread',
      subjectId: F,
      hash: 'e'.repeat(64),
    })
    expect(back.preserved).toEqual({ threads: 1, general_content_subjects: 1 })
    expect(back.moved).toEqual({ threads: 1, comments: 1, general_content_subjects: 2 })
  }, 60_000)

  test('a troca "Escola" volta junta depois da decisão da professora; com outro vivo de F, fica junta', async () => {
    const S = randomUUID(),
      F = randomUUID()
    const pair = { sourceProfileId: S, targetProfileId: F }
    const block = randomUUID()
    const schoolPost = await post(S, block, false)
    const familyPost = await post(F, block, false)
    const repository = new DrizzleProfileMergeHubRepository(connection.db, now)
    const runId = randomUUID()
    const preview = await repository.preview(runId, pair)
    const key = `hub:wall_post:${school}.${block}`
    await repository.apply(applyOf(runId, pair, preview.inventoryHash, { [key]: 'school' }), target)
    // A professora aprova o jogo da escola, agora em F.
    await connection.sql`update hub.school_wall_posts set status = 'aprovado', decided_at = now(),
      decided_by_account_id = ${teacher}, decided_role = 'professor' where id = ${schoolPost}`
    const back = await repository.revert(revertOf(runId, pair))
    expect(back.moved).toEqual({ school_wall_posts: 2 })
    expect(await ownerOf(schoolPost)).toEqual({
      profile_id: S,
      status: 'aprovado',
      decided_by_account_id: teacher,
    })
    expect(await ownerOf(familyPost)).toMatchObject({ profile_id: F, status: 'esperando' })

    // Outra junção: depois dela, F manda um jogo novo no mesmo bloco (o da escola é substituído).
    const S2 = randomUUID(),
      F2 = randomUUID()
    const pair2 = { sourceProfileId: S2, targetProfileId: F2 }
    const block2 = randomUUID()
    const schoolPost2 = await post(S2, block2, false)
    const familyPost2 = await post(F2, block2, false)
    const runId2 = randomUUID()
    const preview2 = await repository.preview(runId2, pair2)
    await repository.apply(
      applyOf(runId2, pair2, preview2.inventoryHash, {
        [`hub:wall_post:${school}.${block2}`]: 'school',
      }),
      target,
    )
    await connection.sql`update hub.school_wall_posts set status = 'substituido' where id = ${schoolPost2}`
    const fresh = await post(F2, block2, false)
    const back2 = await repository.revert(revertOf(runId2, pair2))
    // O par fica junto onde está (devolver o de F colidiria com o jogo novo vivo de F).
    expect(back2.preserved).toEqual({ school_wall_posts: 2 })
    expect((await ownerOf(schoolPost2))?.profile_id).toBe(F2)
    expect((await ownerOf(familyPost2))?.profile_id).toBe(S2)
    expect(await ownerOf(fresh)).toMatchObject({ profile_id: F2, status: 'esperando' })
  }, 60_000)
})
