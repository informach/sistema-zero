import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createLogger } from '@sistemazero/core/logging'
import { sha256Hex } from '@sistemazero/core/security'
import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/postgres-js'
import { Elysia } from 'elysia'
import { z } from 'zod'
import { ActivityAuthoringService } from '../../src/application/activity-library/activity-authoring.service'
import { ActivityLibraryAdminService } from '../../src/application/activity-library/activity-library-admin.service'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import {
  activities,
  activityDrafts,
  activityLibraries,
  activityMaterials,
  schema,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { buildErrorResponse } from '../../src/interfaces/http/error-handler'
import { activityLibraryAdminRoutes } from '../../src/interfaces/http/routes/activity-library.routes'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

/** Real PG/authoring routes. Volume metadata is synthetic; never 201 editorial/R2 accepts. */
describe.skipIf(!accessRightsDatabaseUrl)('FAM27: complete bounded authoring catalogue', () => {
  let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>,
    app: Pick<Elysia, 'handle'>,
    repo: DrizzleActivityLibraryRepository
  const actor = randomUUID(),
    token = 'fam27-fixture',
    base = Date.parse('2026-12-04T12:00:00.000Z')
  let libraryId: string
  const headers = {
    'x-internal-token': token,
    'x-auth-user-id': actor,
    'x-auth-user-role': 'staff',
    'x-auth-user-status': 'active',
  }
  beforeAll(async () => {
    database = await openAccessRightsDatabase()
    const db = database.connection.db
    repo = new DrizzleActivityLibraryRepository(db, () => new Date(base))
    const library = await repo.createLibrary(actor, {
      requestId: randomUUID(),
      slug: 'base-fam27',
      title: 'Biblioteca base',
      description: '',
      curriculumFramework: null,
    })
    libraryId = library.id
    const draft = await repo.createDraft(actor, {
      requestId: randomUUID(),
      libraryId,
      title: 'Atividade base',
    })
    const material = await repo.reserveMaterial(actor, {
      requestId: randomUUID(),
      sha256: sha256Hex(randomUUID()),
      mime: 'application/pdf',
      bytes: 10,
      audience: 'learner',
      title: 'Material base',
      licenseRef: 'proprio',
      licenseNote: 'Fixture sintética.',
    })
    const [libRow] = await db
      .select()
      .from(activityLibraries)
      .where(eq(activityLibraries.id, library.id))
    const [draftRow] = await db.select().from(activityDrafts).where(eq(activityDrafts.id, draft.id))
    const [activityRow] = await db
      .select()
      .from(activities)
      .where(eq(activities.id, draft.activityId))
    const [materialRow] = await db
      .select()
      .from(activityMaterials)
      .where(eq(activityMaterials.id, material.id))
    if (!libRow || !draftRow || !activityRow || !materialRow)
      throw new Error('Missing native metadata fixture')
    const copies = Array.from({ length: 200 }, (_, i) => ({
      id: randomUUID(),
      activityId: randomUUID(),
      draftId: randomUUID(),
      materialId: randomUUID(),
      index: i,
      at: new Date(base + i + 1),
    }))
    await db.transaction(async (tx) => {
      await tx.insert(activityLibraries).values(
        copies.map((row) => ({
          ...libRow,
          id: row.id,
          slug: `volume-${row.id}`,
          title: `Biblioteca ${row.index + 2}`,
          createdAt: row.at,
        })),
      )
      await tx
        .insert(activities)
        .values(copies.map((row) => ({ ...activityRow, id: row.activityId, createdAt: row.at })))
      await tx.insert(activityDrafts).values(
        copies.map((row) => ({
          ...draftRow,
          id: row.draftId,
          activityId: row.activityId,
          createdAt: row.at,
        })),
      )
      await tx.insert(activityMaterials).values(
        copies.map((row) => ({
          ...materialRow,
          id: row.materialId,
          sha256: sha256Hex(row.materialId),
          title: `Material ${row.index + 2}`,
          createdAt: row.at,
        })),
      )
    })
    app = new Elysia()
      .onError(({ code, error, set }) => {
        const r = buildErrorResponse({ code, error, logger: createLogger({ level: 'error' }) })
        set.status = r.status
        return r.body
      })
      .use(
        activityLibraryAdminRoutes({
          libraries: new ActivityLibraryAdminService(repo),
          authoring: new ActivityAuthoringService(repo),
          internalToken: token,
        }),
      )
  }, 120_000)
  afterAll(async () => {
    await database?.close()
  }, 30_000)
  const Page = z.object({
    items: z.array(z.unknown()),
    hasMore: z.boolean(),
    nextCursor: z.unknown().nullable(),
  })
  async function walk(path: string) {
    const items: unknown[] = []
    let cursor: unknown = null
    for (let i = 0; i < 30; i++) {
      const query = new URLSearchParams({ limit: '20' })
      if (cursor) query.set('after', JSON.stringify(cursor))
      const response = await app.handle(
        new Request(`http://members.test/members/admin/${path}?${query}`, { headers }),
      )
      expect(response.status).toBe(200)
      const body: unknown = await response.json()
      const page = Page.parse(body)
      expect(page.items.length).toBeLessThanOrEqual(20)
      items.push(...page.items)
      if (!page.hasMore) return items
      cursor = page.nextCursor
    }
    throw new Error('Catalogue cursor did not progress')
  }
  test('library201 can be reached from the administrative route', async () => {
    expect(await walk('activity-libraries')).toHaveLength(201)
  })
  test('activity201 can be reached within its library', async () => {
    expect(await walk(`activity-libraries/${libraryId}/activities`)).toHaveLength(201)
  })
  test('material201 can be reached without listing all objects at once', async () => {
    expect(await walk('activity-materials')).toHaveLength(201)
  })

  test('precise keyset keeps microseconds and equal-time UUIDs in all three lists', async () => {
    for (const table of ['activity_libraries', 'activities', 'activity_materials'] as const) {
      const name = sql.raw(`members.${table}`)
      await database.connection.db.execute(
        sql`with ordered as (select id,row_number() over(order by created_at,id) n from ${name}) update ${name} t set created_at='2026-12-04T12:00:00.000001Z'::timestamptz+((o.n/2)::int*interval '1 microsecond') from ordered o where t.id=o.id`,
      )
    }
    for (const [path, table, idField, direction] of [
      ['activity-libraries', 'activity_libraries', 'id', 'asc'],
      [`activity-libraries/${libraryId}/activities`, 'activities', 'activityId', 'asc'],
      ['activity-materials', 'activity_materials', 'id', 'desc'],
    ] as const) {
      const rows = await walk(path)
      const expected = await database.connection.db.execute<{ id: string }>(
        sql`select id from ${sql.raw(`members.${table}`)} order by created_at ${sql.raw(direction)},id`,
      )
      expect(rows.map((row) => z.record(z.string(), z.unknown()).parse(row)[idField])).toEqual(
        Array.from(expected, (row) => row.id),
      )
    }
  })
  test('library counts are batched in one readonly snapshot; point summary retains versions and scope', async () => {
    const statements: string[] = []
    const db = drizzle(database.connection.sql, {
      schema,
      casing: 'snake_case',
      logger: {
        logQuery(query) {
          statements.push(query)
        },
      },
    })
    const counted = new DrizzleActivityLibraryRepository(db, () => new Date(base))
    const page = await counted.listLibraries({ limit: 20 })
    expect(
      statements.filter((statement) => statement.toLowerCase().startsWith('select')).length,
    ).toBe(2)
    const own = page.items.find((item) => item.id === libraryId)
    expect(own?.activityCount).toBe(201)
    expect(own?.publishedActivityCount).toBe(0)
    const row = (await repo.listActivities(libraryId, { limit: 1 })).items[0]
    if (!row) throw new Error('Missing native activity projection')
    expect(await repo.getActivitySummary(libraryId, row.activityId)).toEqual(row)
    const other = (await repo.listLibraries()).items.find((item) => item.id !== libraryId)
    if (!other) throw new Error('Missing second library')
    const response = await app.handle(
      new Request(
        `http://members.test/members/admin/activity-libraries/${other.id}/activities/${row.activityId}`,
        { headers },
      ),
    )
    expect(response.status).toBe(404)
    const renamed = await repo.updateLibrary(actor, {
      requestId: randomUUID(),
      libraryId,
      expectedVersion: own?.version ?? 1,
      title: 'Biblioteca renomeada',
      description: '',
      curriculumFramework: null,
    })
    expect(renamed.version).toBe(2)
    expect((await walk('activity-libraries')).length).toBe(201)
  })
  test('arquivados saem da fila e das duas contagens, preservando a consulta por ID', async () => {
    const before = await repo.getLibrary(libraryId)
    const first = (await repo.listActivities(libraryId, { limit: 1 })).items[0]!
    const setState = (state: 'active' | 'archived') =>
      database.connection.db
        .update(activityDrafts)
        .set({ state })
        .where(eq(activityDrafts.id, first.draftId))
    await setState('archived')
    try {
      const page = await repo.listActivities(libraryId, { limit: 1 })
      expect(page.items).toHaveLength(1)
      expect(page.items[0]?.activityId).not.toBe(first.activityId)
      expect((await repo.getLibrary(libraryId)).activityCount).toBe(before.activityCount - 1)
      const listed = (await repo.listLibraries()).items.find((row) => row.id === libraryId)
      expect(listed?.activityCount).toBe(before.activityCount - 1)
      expect(listed?.publishedActivityCount).toBe(before.publishedActivityCount)
      expect(await repo.getActivitySummary(libraryId, first.activityId)).toEqual(first)
    } finally {
      await setState('active')
    }
  })

  test('navigation rejects invalid scope/limit and never broadens staff or child authority', async () => {
    const page = await repo.listActivities(libraryId, { limit: 1 }),
      cursor = page.nextCursor
    if (!cursor) throw new Error('Missing real cursor')
    for (const path of [
      'activity-libraries?limit=21',
      'activity-materials?limit=0',
      'activity-libraries?role=admin',
      `activity-libraries?after=${encodeURIComponent(JSON.stringify(cursor))}`,
      `activity-libraries/${randomUUID()}/activities?after=${encodeURIComponent(JSON.stringify(cursor))}`,
      'activity-libraries?after=malformed',
    ])
      expect(
        (await app.handle(new Request(`http://members.test/members/admin/${path}`, { headers })))
          .status,
      ).toBe(400)
    const refusals: Record<string, string>[] = [
      { 'x-auth-user-role': 'professor' },
      { 'x-auth-kids-context': 'student' },
      { 'x-auth-user-status': 'suspended' },
    ]
    for (const overrides of refusals) {
      expect(
        (
          await app.handle(
            new Request('http://members.test/members/admin/activity-libraries?limit=1', {
              headers: { ...headers, ...overrides },
            }),
          )
        ).status,
      ).toBe(403)
    }
  })
})
