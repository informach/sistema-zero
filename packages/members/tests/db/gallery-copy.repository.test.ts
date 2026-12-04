import { afterAll, afterEach, beforeAll, expect, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  type GallerySubmission,
  type PintaLessonDelivery,
  pintaLessonDeliveryKey,
} from '@sistemazero/core/learning'
import {
  type PintaLessonModel,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { createAsset, pintaAssetToWire } from '@sistemazero/pinta/assets'
import {
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { automapFixture } from '../../../pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../../pinta/src/tiles/regionMap'
import { PintaLessonModelSourceService } from '../../src/application/learning/pinta-lesson-model-source.service'
import { CREATION_LIMITS } from '../../src/domain/creations/creation'
import {
  GALLERY_COPY_CLEANUP_DELAY_MS,
  GALLERY_COPY_PENDING_LIMIT,
} from '../../src/domain/ports/gallery-copy-repository.port'
import { DrizzleCreationCleanupRepository } from '../../src/infrastructure/persistence/drizzle/creation-cleanup.repository'
import { DrizzleCreationsRepository } from '../../src/infrastructure/persistence/drizzle/creations.repository'
import { createDbConnection } from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleGalleryCopyRepository } from '../../src/infrastructure/persistence/drizzle/gallery-copy.repository'
import { DrizzleLessonDraftRepository } from '../../src/infrastructure/persistence/drizzle/lesson-draft.repository'
import { accountDeletionFences } from '../../src/infrastructure/persistence/drizzle/schema'
import { DrizzleStudioSubmissionRepository } from '../../src/infrastructure/persistence/drizzle/studio-submission.repository'
import { DrizzleUserDataPurgeRepository } from '../../src/infrastructure/persistence/drizzle/user-data-purge.repository'
import { parsePublishedLessonBlock } from '../../src/interfaces/http/lesson-draft.dtos'

const url = process.env.GALLERY_QA_DATABASE_URL
if (url && !/^\/sz_gallery_qa_[a-z0-9_]+$/.test(new URL(url).pathname))
  throw new Error('GALLERY_QA_DATABASE_URL must name a disposable sz_gallery_qa_* database.')
const connection = url ? createDbConnection(url) : null
const get = () => {
  if (!connection) throw new Error('Missing disposable gallery database')
  return connection
}
const courseId = randomUUID(),
  moduleId = randomUUID(),
  lessonId = randomUUID(),
  blockId = randomUUID(),
  pintaBlockId = randomUUID(),
  revision = 'b'.repeat(32)
beforeAll(async () => {
  if (!connection) return
  const migrationsFolder = resolve(
    import.meta.dir,
    '../../src/infrastructure/persistence/drizzle/migrations',
  )
  const migrations = readMigrationFiles({ migrationsFolder })
  // As in learning-migrations.test.ts, historical enum additions must commit
  // before later statements use them. Upgrade from the real 0077 baseline.
  const [existing] = await connection.sql`select to_regclass('members.entitlements') as name`
  if (existing?.name) throw new Error('Gallery QA requires a fresh disposable database.')
  for (const migration of migrations.slice(0, 78))
    for (const statement of migration.sql)
      if (statement.trim()) await connection.sql.unsafe(statement)
  const baseline = migrations[77]
  if (!baseline) throw new Error('Missing pre-upgrade migration baseline')
  await connection.sql`create schema if not exists drizzle`
  await connection.sql`create table if not exists drizzle.members_migrations (id serial primary key, hash text not null, created_at bigint)`
  await connection.sql`insert into drizzle.members_migrations (hash,created_at) values (${baseline.hash},${baseline.folderMillis})`
  await migrate(connection.db, { migrationsFolder, migrationsTable: 'members_migrations' })
  const now = new Date().toISOString()
  await connection.sql`insert into members.courses (id,slug,title,audience,created_at,updated_at) values (${courseId},${`gallery-${courseId}`},'Galeria QA','kids',${now},${now})`
  await connection.sql`insert into members.modules (id,course_id,title,sort_order,created_at,updated_at) values (${moduleId},${courseId},'Unidade',0,${now},${now})`
  await connection.sql`insert into members.lessons (id,module_id,course_id,slug,title,sort_order,is_published,created_at,updated_at) values (${lessonId},${moduleId},${courseId},'galeria','Minha entrega',0,true,${now},${now})`
  await connection.sql`insert into members.lesson_blocks (id,lesson_id,kind,content,content_revision) values (${blockId},${lessonId},'studio','{"kind":"studio","gallery":{"minItems":1,"maxItems":1}}'::jsonb,${revision})`
  const initialDrawing = pintaAssetToWire(
    createAsset({ kind: 'pixel-sprite', name: 'inicio', frameSize: 16 }),
  )
  await connection.sql`insert into members.lesson_blocks (id,lesson_id,sort_order,kind,content,content_revision) values (${pintaBlockId},${lessonId},1,'pinta',${JSON.stringify({ kind: 'pinta', initialAsset: initialDrawing })}::jsonb,${revision})`
}, 60_000)
afterAll(async () => {
  await connection?.close()
})
afterEach(async () => {
  if (connection) await connection.sql`truncate table members.gallery_copy_attempts`
})

function attempt(userId = randomUUID()) {
  const generation = randomUUID(),
    requestId = randomUUID()
  const snapshot: GallerySubmission = {
    kind: 'gallery-delivery',
    version: 1,
    requestId,
    copyGeneration: generation,
    tool: 'studio',
    items: [
      {
        itemId: randomUUID(),
        revision: 1,
        name: 'Projeto',
        kind: 'program',
        storageKey: `creations/${userId}/lesson-submissions/${blockId}/${requestId}/${generation}/item-1/project.gz`,
        parts: [],
      },
    ],
  }
  return {
    userId,
    accountId: userId,
    subjectKind: 'adult_account' as const,
    generation,
    blockId,
    snapshot,
  }
}

test.skipIf(!url)(
  'account purge removes its gallery admissions and accepted snapshots while preserving another profile',
  async () => {
    const { db, sql } = get(),
      repo = new DrizzleGalleryCopyRepository(db),
      value = attempt(),
      other = attempt(),
      now = new Date()
    await repo.reserve(value, now)
    await repo.reserve(other, now)
    await persist(value)
    await new DrizzleUserDataPurgeRepository(db).purgeForUser({
      accountId: value.accountId,
      userIds: [value.userId],
      cleanup: {
        id: randomUUID(),
        prefixes: [`creations/${value.userId}/`],
        createdAt: now,
        notBefore: new Date(now.getTime() + GALLERY_COPY_CLEANUP_DELAY_MS),
      },
    })
    expect(
      await sql`select generation from members.gallery_copy_attempts where account_id=${value.accountId}`,
    ).toHaveLength(0)
    expect(
      await sql`select id from members.studio_submissions where user_id=${value.userId}`,
    ).toHaveLength(0)
    expect(
      await sql`select id from members.lesson_evidence where user_id=${value.userId}`,
    ).toHaveLength(0)
    expect(
      await sql`select generation from members.gallery_copy_attempts where generation=${other.generation}`,
    ).toHaveLength(1)
    expect(
      await sql`select account_id from members.account_deletion_fences where account_id=${value.accountId}`,
    ).toHaveLength(1)
  },
)
function persist(
  value: {
    userId: string
    accountId: string
    subjectKind: 'adult_account' | 'learner_profile'
    blockId: string
    snapshot: { requestId: string }
  },
  contentRevision = revision,
) {
  return new DrizzleStudioSubmissionRepository(get().db).upsert(
    {
      id: randomUUID(),
      userId: value.userId,
      accountId: value.accountId,
      subjectKind: value.subjectKind,
      blockId: value.blockId,
      lessonId,
      courseId,
      project: value.snapshot,
      submittedAt: new Date(),
    },
    { revision: contentRevision, galleryRequestId: value.snapshot.requestId },
  )
}

async function expectRejected(operation: Promise<unknown>, code: string) {
  // Bun 1.3.11's promise rejection matcher can block postgres.js socket progress.
  // Await the real operation before asserting; an unexpected success remains a failure.
  const outcome = await operation.then(
    () => ({ accepted: true }),
    (error: { code?: string }) => ({ code: error.code }),
  )
  expect(outcome).toEqual({ code })
}

test.skipIf(!url)(
  'atomic gallery no-op returns the winner receipt and does not retain the losing files',
  async () => {
    const { db, sql } = get(),
      repo = new DrizzleGalleryCopyRepository(db),
      now = new Date()
    const loser = attempt(),
      winner = { ...loser, generation: randomUUID(), snapshot: structuredClone(loser.snapshot) }
    winner.snapshot.copyGeneration = winner.generation
    for (const item of winner.snapshot.items)
      item.storageKey = item.storageKey.replace(loser.generation, winner.generation)
    await repo.reserve(loser, now)
    await repo.reserve(winner, now)
    await persist(winner, revision)
    const result = await persist(loser)
    expect(result).toMatchObject({
      duplicateGallery: true,
      receipt: { submittedAt: expect.any(String) },
    })
    const [saved] =
      await sql`select project from members.studio_submissions where user_id=${winner.userId} and block_id=${blockId}`
    expect(saved?.project).toEqual(winner.snapshot)
    expect(result?.receipt).not.toHaveProperty('score')
    expect(
      await sql`select id from members.lesson_evidence where user_id=${winner.userId} and block_id=${blockId}`,
    ).toHaveLength(1)
    const due = new Date(now.getTime() + GALLERY_COPY_CLEANUP_DELAY_MS)
    expect(await repo.claimDue(due, now)).toMatchObject({ scope: 'gallery', id: loser.generation })
  },
)

test.skipIf(!url)(
  'registered generations bind owner, block, snapshot and expiration; cleanup waits 24h',
  async () => {
    const repo = new DrizzleGalleryCopyRepository(get().db),
      value = attempt(),
      now = new Date()
    await repo.reserve(value, now)
    await repo.assertActive(value, now)
    await expectRejected(
      repo.assertActive({ ...value, userId: randomUUID() }, now),
      'LEARNING_CONFLICT',
    )
    await expectRejected(
      repo.assertActive(
        { ...value, snapshot: { ...value.snapshot, requestId: randomUUID() } },
        now,
      ),
      'LEARNING_CONFLICT',
    )
    await expectRejected(
      repo.assertActive(value, new Date(now.getTime() + 3_600_000)),
      'LEARNING_CONFLICT',
    )
    expect(
      await repo.claimDue(new Date(now.getTime() + GALLERY_COPY_CLEANUP_DELAY_MS - 1), now),
    ).toBeNull()
    expect(await repo.complete(value.generation, now)).toBe(false)
    const due = new Date(now.getTime() + GALLERY_COPY_CLEANUP_DELAY_MS)
    const claim = await repo.claimDue(due, now)
    expect(claim).toMatchObject({ scope: 'gallery', id: value.generation, attempts: 1 })
    expect(claim?.prefixes).toEqual([
      `creations/${value.userId}/lesson-submissions/${blockId}/${value.snapshot.requestId}/${value.generation}/`,
    ])
    await expectRejected(persist(value), 'LEARNING_CONFLICT')
    expect(
      await repo.fail(value.generation, 'R2 indisponível', due, new Date(due.getTime() + 60_000)),
    ).toBe(true)
    expect(await repo.claimDue(new Date(due.getTime() + 1), now)).toBeNull()
    expect(await repo.claimDue(new Date(due.getTime() + 60_000), now)).toMatchObject({
      id: value.generation,
      attempts: 2,
    })
    expect(await repo.complete(value.generation, due)).toBe(true)
    expect(await repo.claimDue(new Date(due.getTime() + 120_000), now)).toBeNull()
  },
)

test.skipIf(!url)(
  'submission retention and rollback are atomic with real evidence and previous snapshots',
  async () => {
    const { db, sql } = get(),
      repo = new DrizzleGalleryCopyRepository(db),
      now = new Date()
    const first = attempt(),
      second = attempt(first.userId)
    await repo.reserve(first, now)
    await expectRejected(persist(first, 'wrong'), 'LEARNING_CONFLICT')
    const [rolledBack] =
      await sql`select retained_at from members.gallery_copy_attempts where generation=${first.generation}`
    expect(rolledBack?.retained_at).toBeNull()
    await persist(first)
    await repo.reserve(second, now)
    await persist(second)
    const [saved] =
      await sql`select project,previous_project from members.studio_submissions where user_id=${first.userId} and block_id=${blockId}`
    expect(saved?.project).toEqual(second.snapshot)
    expect(saved?.previous_project).toEqual(first.snapshot)
    const evidence =
      await sql`select payload from members.lesson_evidence where user_id=${first.userId} and block_id=${blockId}`
    expect(evidence.map((row) => (row.payload as { project: unknown }).project)).toEqual([
      first.snapshot,
      second.snapshot,
    ])
    expect(
      await repo.claimDue(new Date(now.getTime() + 2 * GALLERY_COPY_CLEANUP_DELAY_MS), now),
    ).toBeNull()
  },
)

test.skipIf(!url)(
  'pending generation admission is bounded per profile without blocking another profile',
  async () => {
    const { db, sql } = get(),
      repo = new DrizzleGalleryCopyRepository(db),
      value = attempt(),
      now = new Date()
    const rows = Array.from({ length: GALLERY_COPY_PENDING_LIMIT }, () => attempt(value.userId))
    // Seed the exact admission boundary; exercising 128 equivalent inserts adds no coverage.
    for (const row of rows)
      await sql`insert into members.gallery_copy_attempts (generation,account_id,user_id,block_id,snapshot,created_at,expires_at,not_before, subject_kind) values (${row.generation},${row.accountId},${row.userId},${blockId},${JSON.stringify(row.snapshot)}::jsonb,${now.toISOString()},${new Date(now.getTime() + 3_600_000).toISOString()},${new Date(now.getTime() + GALLERY_COPY_CLEANUP_DELAY_MS).toISOString()}, 'adult_account')`
    await expectRejected(repo.reserve(value, now), 'VALIDATION_ERROR')
    await repo.reserve(attempt(), now)
    await sql`delete from members.gallery_copy_attempts where user_id=${value.userId}`
  },
)

test.skipIf(!url)(
  'cleanup only returns gallery jobs to a worker that advertises that scope',
  async () => {
    const { db, sql } = get(),
      repo = new DrizzleGalleryCopyRepository(db),
      now = new Date(),
      old = new Date(now.getTime() - 2 * GALLERY_COPY_CLEANUP_DELAY_MS),
      value = attempt()
    await repo.reserve(value, old)
    const queue = new DrizzleCreationCleanupRepository(db)
    expect(await queue.claimDue(now, old, [])).toBeNull()
    const job = await queue.claimDue(now, old, ['gallery'])
    expect(job).toMatchObject({ scope: 'gallery', id: value.generation })
    expect(await queue.complete(value.generation, now)).toBe(true)
    await sql`delete from members.gallery_copy_attempts where generation=${value.generation}`
  },
)

test.skipIf(!url).each(['submission', 'cleanup'] as const)(
  'owner lock serializes %s winning a real cleanup race',
  async (winner) => {
    const { db, sql } = get(),
      repo = new DrizzleGalleryCopyRepository(db),
      value = attempt(),
      now = new Date()
    await repo.reserve(value, now)
    const gateEntered = Promise.withResolvers<void>(),
      release = Promise.withResolvers<void>()
    const gate = sql.begin(async (tx) => {
      await tx`select pg_advisory_xact_lock(hashtextextended(${`members-account:${value.accountId}`}, 0))`
      gateEntered.resolve()
      await release.promise
    })
    await gateEntered.promise
    async function waitForBlocked(count: number) {
      const deadline = performance.now() + 3000
      while (performance.now() < deadline) {
        const [row] =
          await sql`select count(*)::integer as total from pg_stat_activity where datname=current_database() and wait_event='advisory'`
        if (row?.total === count) return
        await Bun.sleep(10)
      }
      throw new Error(`Expected ${count} real PostgreSQL advisory-lock waiters`)
    }
    // Advance only the cleanup clock to force both transaction branches to contend;
    // persistence retains its real wall clock and can still accept the active ticket.
    const cleanupNow = new Date(now.getTime() + GALLERY_COPY_CLEANUP_DELAY_MS)
    const submit = () =>
      persist(value).then(
        () => 'saved',
        (error: { code?: string }) => error.code,
      )
    const clean = () => repo.claimDue(cleanupNow, now)
    let submitted: Promise<unknown> | undefined, cleaned: Promise<unknown> | undefined
    try {
      if (winner === 'submission') submitted = submit()
      else cleaned = clean()
      await waitForBlocked(1)
      if (winner === 'submission') cleaned = clean()
      else submitted = submit()
      await waitForBlocked(2)
      release.resolve()
      await gate
      const [submission, cleanup] = await Promise.all([submitted, cleaned])
      if (winner === 'submission') {
        expect(submission).toBe('saved')
        expect(cleanup).toBeNull()
      } else {
        expect(submission).toBe('LEARNING_CONFLICT')
        expect(cleanup).toMatchObject({ scope: 'gallery', id: value.generation })
      }
      const [row] =
        await sql`select retained_at,retired_at from members.gallery_copy_attempts where generation=${value.generation}`
      expect(Boolean(row?.retained_at)).toBe(winner === 'submission')
      expect(Boolean(row?.retired_at)).toBe(winner === 'cleanup')
    } finally {
      release.resolve()
      await gate
      await Promise.allSettled(
        [submitted, cleaned].filter((p): p is Promise<unknown> => Boolean(p)),
      )
    }
  },
  10_000,
)

function pintaAttempt(userId = randomUUID()) {
  const generation = randomUUID(),
    requestId = randomUUID()
  const snapshot: PintaLessonDelivery = {
    kind: 'pinta-lesson-delivery',
    version: 1,
    requestId,
    copyGeneration: generation,
    blockRevision: revision,
    source: {
      itemId: pintaBlockId,
      revision: 1,
      formatVersion: 8,
      storageKey: pintaLessonDeliveryKey(userId, pintaBlockId, requestId, generation),
    },
  }
  return {
    userId,
    accountId: userId,
    subjectKind: 'adult_account' as const,
    generation,
    blockId: pintaBlockId,
    snapshot,
  }
}

test.skipIf(!url)(
  'commit público não promove formato 8 da aula sem a prova privada dos bytes selados',
  async () => {
    const owner = randomUUID(),
      now = new Date(),
      repo = new DrizzleCreationsRepository(get().db)
    const reserved = await repo.reserveUpload({
      userId: owner,
      accountId: owner,
      tool: 'lesson-pinta',
      itemId: pintaBlockId,
      name: 'Meu mapa',
      kind: 'tilemap',
      itemUpdatedAt: now,
      bytes: 100,
      thumb: null,
      formatVersion: 8,
      maxReadFormatVersion: 8,
      contentFingerprint: 'v2:' + 'a'.repeat(64),
      now,
      limits: CREATION_LIMITS,
    })
    if (!reserved.ok) throw Error(reserved.reason)
    const result = await repo.commit({
      userId: owner,
      tool: 'lesson-pinta',
      itemId: pintaBlockId,
      revision: reserved.revision,
      storageRef: 'unverified-browser-pointer',
      now,
      limits: CREATION_LIMITS,
    })
    expect(result).toEqual({ ok: false, reason: 'client-outdated', requiredVersion: 8 })
    const current = await repo.get(owner, 'lesson-pinta', pintaBlockId)
    expect(current?.revision).toBe(0)
    expect(current?.storageRef).toBeNull()
    expect(current?.pending?.revision).toBe(reserved.revision)
  },
)

test.skipIf(!url)('envio legado concorrente não substitui o documento Pinta aceito', async () => {
  const { db, sql } = get(),
    value = pintaAttempt(),
    now = new Date()
  await new DrizzleGalleryCopyRepository(db).reserve(value, now)
  await persist(value)
  const legacy = pintaAssetToWire(
    createAsset({ kind: 'pixel-sprite', name: 'aba antiga', frameSize: 16 }),
  )
  await expectRejected(
    new DrizzleStudioSubmissionRepository(db).upsert(
      {
        id: randomUUID(),
        userId: value.userId,
        accountId: value.accountId,
        subjectKind: value.subjectKind,
        blockId: value.blockId,
        lessonId,
        courseId,
        project: legacy,
        submittedAt: now,
      },
      { revision },
    ),
    'LEARNING_CONFLICT',
  )
  const [saved] = await sql.unsafe(
    'select project,previous_project from members.studio_submissions where user_id=$1 and block_id=$2',
    [value.userId, value.blockId],
  )
  expect(saved?.project).toEqual(value.snapshot)
  expect(saved?.previous_project).toBeNull()
  const evidence = await sql.unsafe(
    'select id from members.lesson_evidence where user_id=$1 and block_id=$2',
    [value.userId, value.blockId],
  )
  expect(evidence).toHaveLength(1)
})

test.skipIf(!url)(
  'documento Pinta retém a geração aceita e devolve seu recibo no retry concorrente',
  async () => {
    const { db, sql } = get(),
      repo = new DrizzleGalleryCopyRepository(db),
      now = new Date()
    const loser = pintaAttempt()
    const winner = { ...loser, generation: randomUUID(), snapshot: structuredClone(loser.snapshot) }
    winner.snapshot.copyGeneration = winner.generation
    winner.snapshot.source.storageKey = pintaLessonDeliveryKey(
      winner.userId,
      winner.blockId,
      winner.snapshot.requestId,
      winner.generation,
    )
    await repo.reserve(loser, now)
    await repo.reserve(winner, now)
    await persist(winner)
    const duplicate = await persist(loser)
    expect(duplicate).toHaveProperty('duplicateGallery', true)
    const [saved] = await sql.unsafe(
      'select project from members.studio_submissions where user_id=$1 and block_id=$2',
      [winner.userId, winner.blockId],
    )
    expect(saved?.project).toEqual(winner.snapshot)
    const evidence = await sql.unsafe(
      'select id from members.lesson_evidence where user_id=$1 and block_id=$2',
      [winner.userId, winner.blockId],
    )
    expect(evidence).toHaveLength(1)
    const due = new Date(now.getTime() + GALLERY_COPY_CLEANUP_DELAY_MS)
    expect(await repo.claimDue(due, now)).toMatchObject({ id: loser.generation, scope: 'gallery' })
    expect(await repo.claimDue(due, now)).toBeNull()
  },
)

test.skipIf(!url)(
  'documento Pinta conserva cópia anterior e desfaz a retenção se a revisão do bloco mudou',
  async () => {
    const { db, sql } = get(),
      repo = new DrizzleGalleryCopyRepository(db),
      now = new Date()
    const first = pintaAttempt(),
      second = pintaAttempt(first.userId)
    await repo.reserve(first, now)
    await expectRejected(persist(first, 'wrong'), 'LEARNING_CONFLICT')
    const [before] = await sql.unsafe(
      'select retained_at from members.gallery_copy_attempts where generation=$1',
      [first.generation],
    )
    expect(before?.retained_at).toBeNull()
    await persist(first)
    await repo.reserve(second, now)
    await persist(second)
    const [saved] = await sql.unsafe(
      'select project,previous_project from members.studio_submissions where user_id=$1 and block_id=$2',
      [first.userId, first.blockId],
    )
    expect(saved?.project).toEqual(second.snapshot)
    expect(saved?.previous_project).toEqual(first.snapshot)
    await expectRejected(persist(first), 'LEARNING_CONFLICT')
    expect(
      await repo.claimDue(new Date(now.getTime() + 2 * GALLERY_COPY_CLEANUP_DELAY_MS), now),
    ).toBeNull()
  },
)

async function sealedLessonReservation(audience: 'kids' | 'adult' = 'kids') {
  const userId = randomUUID(),
    accountId = audience === 'adult' ? userId : randomUUID(),
    now = new Date()
  const repo = new DrizzleCreationsRepository(get().db, audience)
  const input = {
    userId,
    accountId,
    tool: 'lesson-pinta' as const,
    itemId: pintaBlockId,
    name: 'Mapa selado',
    kind: 'tilemap',
    itemUpdatedAt: now,
    bytes: 100,
    thumb: null,
    formatVersion: 8,
    maxReadFormatVersion: 8,
    contentFingerprint: 'v2:' + 'b'.repeat(64),
    now,
    limits: CREATION_LIMITS,
  }
  const reservation = await repo.reserveUpload(input)
  if (!reservation.ok) throw Error(reservation.reason)
  const ticket = {
    protocol: PINTA_LESSON_STORAGE_PROTOCOL,
    userId,
    accountId,
    audience,
    blockId: pintaBlockId,
    revision: reservation.revision,
    formatVersion: 8 as const,
    name: input.name,
    kind: input.kind,
    bytes: input.bytes,
    contentFingerprint: input.contentFingerprint,
  }
  const commit = {
    userId,
    tool: input.tool,
    itemId: pintaBlockId,
    revision: reservation.revision,
    storageRef: pintaLessonDraftSealedKey(userId, pintaBlockId, reservation.revision, audience),
    pintaLessonProof: { ticket, sha256: 'c'.repeat(64) },
    now,
    limits: CREATION_LIMITS,
  }
  return { repo, input, commit }
}

test.skipIf(!url)(
  'prova privada promove somente a revisão selada e retry preserva outra reserva em voo',
  async () => {
    for (const audience of ['kids', 'adult'] as const) {
      const f = await sealedLessonReservation(audience)
      expect(await f.repo.commit(f.commit)).toMatchObject({ ok: true, alreadyCommitted: false })
      const saved = await f.repo.get(f.input.userId, f.input.tool, pintaBlockId)
      expect(saved).toMatchObject({
        revision: f.commit.revision,
        storageRef: f.commit.storageRef,
        contentFingerprint: f.input.contentFingerprint,
        formatVersion: 8,
        pending: null,
      })
      const nextFormat = audience === 'adult' ? 9 : 8
      const next = await f.repo.reserveUpload({
        ...f.input,
        formatVersion: nextFormat,
        maxReadFormatVersion: nextFormat,
        name: 'Próxima edição',
        baseRevision: f.commit.revision,
      })
      if (!next.ok) throw Error(next.reason)
      expect(await f.repo.commit(f.commit)).toEqual({
        ok: true,
        alreadyCommitted: true,
        previousStorageRef: null,
        releasedPartRefs: [],
      })
      expect(
        (await f.repo.get(f.input.userId, f.input.tool, pintaBlockId))?.pending?.revision,
      ).toBe(next.revision)
      const { pintaLessonProof: _proof, ...publicCommit } = f.commit
      expect(await f.repo.commit(publicCommit)).toEqual({
        ok: false,
        reason: 'client-outdated',
        requiredVersion: nextFormat,
      })
    }
  },
)

test.skipIf(!url)(
  'prova de outro dono, público, revisão, conteúdo ou chave não consome a reserva',
  async () => {
    const f = await sealedLessonReservation()
    for (const changes of [
      { userId: randomUUID() },
      { accountId: randomUUID() },
      { audience: 'adult' as const },
      { revision: f.commit.revision + 1 },
      { contentFingerprint: 'v2:' + 'd'.repeat(64) },
      { name: 'Outro mapa' },
      { kind: 'pixel-sprite' },
      { bytes: 99 },
    ]) {
      const result = await f.repo.commit({
        ...f.commit,
        pintaLessonProof: {
          ...f.commit.pintaLessonProof,
          ticket: { ...f.commit.pintaLessonProof.ticket, ...changes },
        },
      })
      expect(result).toEqual({ ok: false, reason: 'manifest-mismatch' })
      expect(
        (await f.repo.get(f.input.userId, f.input.tool, pintaBlockId))?.pending?.revision,
      ).toBe(f.commit.revision)
    }
    expect(await f.repo.commit({ ...f.commit, storageRef: 'browser-key' })).toEqual({
      ok: false,
      reason: 'manifest-mismatch',
    })
    expect(await f.repo.commit(f.commit)).toMatchObject({ ok: true })
    expect(
      await f.repo.commit({
        ...f.commit,
        pintaLessonProof: {
          ...f.commit.pintaLessonProof,
          ticket: {
            ...f.commit.pintaLessonProof.ticket,
            name: 'metadados incompatíveis após aceite',
          },
        },
      }),
    ).toEqual({ ok: false, reason: 'manifest-mismatch' })
  },
)

test.skipIf(!url)(
  'quota continua atômica após o selo e revisão recusada não ressuscita',
  async () => {
    const f = await sealedLessonReservation()
    expect(
      await f.repo.commit({ ...f.commit, limits: { ...CREATION_LIMITS, maxTotalBytes: 99 } }),
    ).toEqual({ ok: false, reason: 'total-bytes' })
    expect((await f.repo.get(f.input.userId, f.input.tool, pintaBlockId))?.pending).toBeNull()
    expect(await f.repo.commit(f.commit)).toEqual({ ok: false })
    expect((await f.repo.get(f.input.userId, f.input.tool, pintaBlockId))?.storageRef).toBeNull()
  },
)

test.skipIf(!url)(
  'cerca da conta impede o commit privado sob a mesma transação da revisão',
  async () => {
    const f = await sealedLessonReservation()
    await get()
      .db.insert(accountDeletionFences)
      .values({ accountId: f.input.accountId, createdAt: new Date() })
    expect(await f.repo.isAccountDeleting(f.input.accountId)).toBe(true)
    expect(await f.repo.commit(f.commit)).toEqual({ ok: false, reason: 'account-deleting' })
    const row = await f.repo.get(f.input.userId, f.input.tool, pintaBlockId)
    expect(row?.revision).toBe(0)
    expect(row?.storageRef).toBeNull()
    expect(row?.pending?.revision).toBe(f.commit.revision)
  },
)

test.skipIf(!url)(
  'prova válida de reserva substituída conserva conflito de revisão e não promove bytes antigos',
  async () => {
    const f = await sealedLessonReservation()
    const newer = await f.repo.reserveUpload({ ...f.input, baseRevision: 0 })
    if (!newer.ok) throw Error(newer.reason)
    expect(await f.repo.commit(f.commit)).toEqual({ ok: false })
    const row = await f.repo.get(f.input.userId, f.input.tool, pintaBlockId)
    expect(row?.revision).toBe(0)
    expect(row?.storageRef).toBeNull()
    expect(row?.pending?.revision).toBe(newer.revision)
  },
)

test.skipIf(!url)(
  'restaurar Pinta atual e anterior troca referências inteiras, mantém evidências e não libera os arquivos',
  async () => {
    const { db, sql } = get(),
      copies = new DrizzleGalleryCopyRepository(db),
      submissions = new DrizzleStudioSubmissionRepository(db)
    const first = pintaAttempt(),
      second = pintaAttempt(first.userId),
      now = new Date()
    for (const value of [first, second]) {
      await copies.reserve(value, now)
      await persist(value)
    }
    const staffId = randomUUID()
    await submissions.markReviewed({
      userId: first.userId,
      blockId: first.blockId,
      reviewed: true,
      staffId,
      now,
    })
    await sql.unsafe(
      'update members.studio_submissions set message=$1,message_spoken=true where user_id=$2 and block_id=$3',
      ['recado preservado', first.userId, first.blockId],
    )
    for (const [current, previous] of [
      [first, second],
      [second, first],
    ]) {
      if (!current || !previous) throw Error('Missing restore fixture')
      expect(
        await submissions.restorePrevious({ userId: first.userId, blockId: first.blockId }),
      ).toBe(true)
      expect((await submissions.getOne(first.userId, first.blockId))?.project).toEqual(
        current.snapshot,
      )
      expect((await submissions.getPrevious(first.userId, first.blockId))?.project).toEqual(
        previous.snapshot,
      )
      const [row] = await sql.unsafe(
        'select message,message_spoken,reviewed_by,content_fingerprint from members.studio_submissions where user_id=$1 and block_id=$2',
        [first.userId, first.blockId],
      )
      expect(row).toMatchObject({
        message: 'recado preservado',
        message_spoken: true,
        reviewed_by: staffId,
        content_fingerprint: null,
      })
    }
    const evidence = await sql.unsafe(
      'select payload from members.lesson_evidence where user_id=$1 and block_id=$2',
      [first.userId, first.blockId],
    )
    expect(evidence).toHaveLength(2)
    expect(evidence.map((row) => row.payload.project)).toEqual(
      expect.arrayContaining([first.snapshot, second.snapshot]),
    )
    expect(
      await copies.claimDue(new Date(now.getTime() + 2 * GALLERY_COPY_CLEANUP_DELAY_MS), now),
    ).toBeNull()
  },
)

test.skipIf(!url)(
  'vínculo do modelo exige os bytes conferidos e bloqueia substituição parcial na mesma transação do rascunho',
  async () => {
    const { db, sql } = get(),
      repo = new DrizzleLessonDraftRepository(db, parsePublishedLessonBlock)
    const id = randomUUID(),
      block = randomUUID(),
      authorId = randomUUID(),
      now = new Date().toISOString()
    await sql`insert into members.lessons (id,module_id,course_id,slug,title,sort_order,is_published,created_at,updated_at) values (${id},${moduleId},${courseId},${'modelo-' + id},'Modelo completo',10,false,${now},${now})`
    const legacy = pintaAssetToWire(
      createAsset({ kind: 'pixel-sprite', name: 'inicio', frameSize: 16 }),
    )
    await sql`insert into members.lesson_blocks (id,lesson_id,kind,content,content_revision) values (${block},${id},'pinta',${JSON.stringify({ kind: 'pinta', initialAsset: legacy })}::jsonb,${revision})`
    const { map, sheet, book } = await automapFixture(),
      prepared = prepareMapRegions(map)
    if (!prepared.ok) throw Error(prepared.reason)
    const file = await writePintaLessonDocument({ ...prepared.map, schema: 9, automapping: book }, [
      sheet,
    ])
    if (!file.ok) throw Error(file.reason)
    const contentFingerprint = await pintaLessonDocumentFingerprint(file.document)
    if (!contentFingerprint) throw Error('Missing fingerprint')
    const gzip = gzipSync(file.json),
      sha256 = createHash('sha256').update(gzip).digest('hex')
    const model: PintaLessonModel = {
      kind: 'pinta-lesson-model',
      version: 1,
      formatVersion: 8,
      bytes: gzip.length,
      sha256,
      contentFingerprint,
      root: {
        id: file.document.root.id,
        name: file.document.root.name,
        kind: file.document.root.kind,
      },
      storageRef: 'r2priv:' + pintaLessonModelKey(sha256),
    }
    let bytes = gzip
    const requests: string[] = []
    const server = Bun.serve({
      hostname: '127.0.0.1',
      port: 0,
      fetch(request) {
        requests.push(new URL(request.url).pathname)
        return new Response(Uint8Array.from(bytes), {
          headers: { 'content-type': 'application/gzip', 'content-length': String(bytes.length) },
        })
      },
    })
    try {
      const base = new URL('private/', server.url).href,
        source = new PintaLessonModelSourceService({
          storageBaseURL: base,
          allowLoopbackHttp: true,
        }),
        sourceURL = new URL(pintaLessonModelKey(sha256), base).href + '?signature=test-only',
        before = await repo.read(id)
      const command = {
        expectedRevision: before.revision,
        operationId: randomUUID(),
        change: { type: 'pinta-model' as const, blockId: block, model },
      }
      await expectRejected(repo.change(id, authorId, command), 'VALIDATION_ERROR')
      expect((await repo.read(id)).revision).toBe(before.revision)
      const unverifiedDocument = structuredClone(before.document),
        unverifiedBlock = unverifiedDocument.blocks[0]
      if (!unverifiedBlock) throw Error('Missing Pinta fixture')
      unverifiedBlock.content.initialAsset = model
      await expectRejected(
        repo.replace(id, authorId, before.revision, randomUUID(), unverifiedDocument),
        'VALIDATION_ERROR',
      )
      expect((await repo.read(id)).document).toEqual(before.document)
      const verified = await source.load(model, sourceURL, AbortSignal.timeout(5000))
      expect(requests).toEqual([new URL(sourceURL).pathname])
      const accepted = await repo.change(id, authorId, command, { verifiedPintaModels: [verified] })
      expect(accepted.document.blocks[0]?.content.initialAsset).toEqual(model)
      expect(JSON.stringify(accepted.document)).not.toContain('signature=')
      expect(JSON.stringify(accepted.document)).not.toContain('pinta-lesson"')
      expect((await repo.change(id, authorId, command)).revision).toBe(accepted.revision)
      const acceptedBlock = accepted.document.blocks[0]
      if (!acceptedBlock) throw Error('Missing accepted model')
      const controls = await repo.change(id, authorId, {
        expectedRevision: accepted.revision,
        operationId: randomUUID(),
        change: {
          type: 'block',
          block: {
            ...acceptedBlock,
            content: { ...acceptedBlock.content, allowTools: ['pencil', 'fill'] },
          },
        },
      })
      await expectRejected(
        repo.change(id, authorId, {
          expectedRevision: controls.revision,
          operationId: randomUUID(),
          change: {
            type: 'block',
            block: { ...acceptedBlock, content: { kind: 'pinta', initialAsset: legacy } },
          },
        }),
        'VALIDATION_ERROR',
      )
      await expectRejected(
        repo.replace(id, authorId, controls.revision, randomUUID(), before.document),
        'VALIDATION_ERROR',
      )
      expect((await repo.read(id)).revision).toBe(controls.revision)
      // The accepted model must survive the real publication canonicalizer, not only the draft DTO.
      expect(await repo.validate(id, controls.revision, [])).toEqual([])
      await repo.publish(id, authorId, controls.revision, randomUUID(), [])
      const [publishedModel] =
        await sql`select content from members.lesson_blocks where id=${block}`
      expect(publishedModel?.content.initialAsset).toEqual(model)
      expect(publishedModel?.content.allowTools).toEqual(['pencil', 'fill'])
      bytes = gzipSync(file.json + ' ')
      const tampered = await source.load(model, sourceURL, AbortSignal.timeout(5000)).then(
        () => ({ accepted: true }),
        () => ({ accepted: false }),
      )
      expect(tampered).toEqual({ accepted: false })
      expect((await repo.read(id)).document).toEqual(controls.document)
      const [saved] = await sql`select document from members.lesson_drafts where lesson_id=${id}`
      expect(saved?.document.blocks[0].content.initialAsset).toEqual(model)
    } finally {
      server.stop(true)
    }
  },
)
