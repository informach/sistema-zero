/** Real owned-GUID PG/legacy motor. Auth/curriculum emission are explicit synthetic frames. */
import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { CurrentLearningActorUnavailableError } from '@sistemazero/core/learning-identity/current-actor'
import { eq, sql } from 'drizzle-orm'
import { CurrentOwnedLessonService } from '../../src/application/creations/current-owned-lesson.service'
import { LearningCreationContext } from '../../src/domain/creations/learning-creation-context'
import {
  currentOwnedLessonCreationStore,
  DrizzleCreationsRepository,
} from '../../src/infrastructure/persistence/drizzle/creations.repository'
import {
  courses,
  creationSubjectBindings,
  creations,
  lessonBlocks,
  lessons,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { currentOwnedLessonFixture } from '../support/current-owned-lesson-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const errorOf = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM115 current-owned adult on physical legacy engine',
  () => {
    let database: Awaited<ReturnType<typeof openAccessRightsDatabase>>
    beforeAll(async () => {
      database = await openAccessRightsDatabase()
    }, 60000)
    afterAll(async () => {
      await database?.close()
    })
    const db = () => database.connection.db
    async function setup() {
      const at = new Date(),
        courseId = randomUUID(),
        moduleId = randomUUID(),
        lessonId = randomUUID(),
        blockId = randomUUID()
      await db()
        .insert(courses)
        .values({
          id: courseId,
          slug: `fam115-${courseId}`,
          title: 'Curso parental sintético',
          learner: 'parents',
          version: 1,
          audience: 'kids',
          status: 'published',
          createdAt: at,
          updatedAt: at,
        })
      await db()
        .insert(modules)
        .values({ id: moduleId, courseId, title: 'Módulo', createdAt: at, updatedAt: at })
      await db().insert(lessons).values({
        id: lessonId,
        moduleId,
        courseId,
        slug: 'aula',
        title: 'Modelo',
        isPublished: true,
        createdAt: at,
        updatedAt: at,
      })
      await db()
        .insert(lessonBlocks)
        .values({
          id: blockId,
          lessonId,
          kind: 'molda',
          contentRevision: 'v1',
          content: { kind: 'molda', start: { kind: 'empty' }, modelName: 'peca' },
        })
      const curriculum = {
        courseId,
        courseVersion: 1,
        lessonId,
        blockId,
        blockRevision: 'v1',
        publication: {
          courseId,
          modality: 'recorded' as const,
          structureRevision: null,
          blocks: [{ id: blockId, revision: 'v1', kind: 'molda', sortOrder: 0 }],
        },
      }
      return (options: Parameters<typeof currentOwnedLessonFixture>[0] = {}) => {
        const f = currentOwnedLessonFixture({ ...options, curriculum }),
          service = new CurrentOwnedLessonService({
            ...f,
            store: (authority) => currentOwnedLessonCreationStore(db(), authority, f.clock),
          }),
          input = {
            tool: 'lesson-molda' as const,
            itemId: blockId,
            name: 'Projeto próprio',
            kind: 'model',
            itemUpdatedAt: f.clock().toISOString(),
            bytes: 12,
            baseRevision: 0,
          }
        return { ...f, service, input }
      }
    }
    test('native accepted reserve/commit/replay/list/remove keep legacy adult keys and preserve same-UUID child', async () => {
      const factory = await setup(),
        f = factory(),
        child = new DrizzleCreationsRepository(db(), 'kids')
      await child.reserveUpload({
        ...f.input,
        itemUpdatedAt: new Date(f.input.itemUpdatedAt),
        userId: f.actor.accountId,
        accountId: randomUUID(),
        thumb: null,
        now: f.clock(),
        limits: { maxItemBytes: 1000, maxTotalBytes: 1000, maxItemsPerTool: 10 },
      })
      const reserved = await f.service.reserve(f.command(f.input))
      expect(reserved.result).toMatchObject({
        revision: 1,
        storageKey: `creations/adult/${f.actor.accountId}/lesson-molda/${f.blockId}/1.json.gz`,
      })
      const selection = { tool: f.input.tool, itemId: f.blockId, revision: 1 }
      expect((await f.service.confirmPrepare(f.command(selection))).result).toMatchObject({
        accepted: false,
        revision: 1,
      })
      await f.service.confirm(f.command(selection))
      await f.service.confirm(f.command(selection))
      expect((await f.service.list(f.command({ tool: f.input.tool }))).result).toMatchObject({
        audience: 'adult',
        items: [{ itemId: f.blockId }],
      })
      await f.service.remove(f.command({ tool: f.input.tool, itemId: f.blockId, baseRevision: 1 }))
      expect((await child.get(f.actor.accountId, f.input.tool, f.blockId))?.pending?.revision).toBe(
        1,
      )
      expect(
        await db()
          .select()
          .from(creationSubjectBindings)
          .where(eq(creationSubjectBindings.userId, f.actor.accountId)),
      ).toHaveLength(2)
    })
    test('unclassified old adult owner stays held and GET creates neither binding nor generation', async () => {
      const factory = await setup(),
        f = factory(),
        legacy = new DrizzleCreationsRepository(db(), 'adult')
      await legacy.reserveUpload({
        ...f.input,
        itemUpdatedAt: new Date(f.input.itemUpdatedAt),
        userId: f.actor.accountId,
        accountId: f.actor.accountId,
        thumb: null,
        now: f.clock(),
        limits: { maxItemBytes: 1000, maxTotalBytes: 1000, maxItemsPerTool: 10 },
      })
      expect(await errorOf(f.service.list(f.command({ tool: f.input.tool })))).toBeInstanceOf(Error)
      expect(
        await db()
          .select()
          .from(creationSubjectBindings)
          .where(eq(creationSubjectBindings.userId, f.actor.accountId)),
      ).toHaveLength(0)
      const rows = await db().execute(
        sql`select 1 from members.creation_subject_generations where subject_id=${f.actor.accountId}::uuid`,
      )
      expect(rows).toHaveLength(0)
    })
    test('concurrent pending reservations keep monotonic revisions, only newest confirms; list capability cannot write', async () => {
      const factory = await setup(),
        f = factory()
      await Promise.all([
        f.service.reserve(f.command(f.input)),
        f.service.reserve(f.command(f.input)),
      ])
      const selection = { tool: f.input.tool, itemId: f.blockId }
      expect(
        await errorOf(f.service.confirm(f.command({ ...selection, revision: 1 }))),
      ).toBeInstanceOf(Error)
      await f.service.confirm(f.command({ ...selection, revision: 2 }))
      expect(
        (await db().select().from(creations).where(eq(creations.userId, f.actor.accountId)))[0]
          ?.revision,
      ).toBe(2)
      const read = LearningCreationContext.capture(f.source, f.clock),
        store = currentOwnedLessonCreationStore(db(), read, f.clock)
      expect(
        await errorOf(
          store.reserveUpload({
            ...f.input,
            itemUpdatedAt: new Date(f.input.itemUpdatedAt),
            userId: f.actor.accountId,
            accountId: f.actor.accountId,
            thumb: null,
            now: f.clock(),
            limits: { maxItemBytes: 1000, maxTotalBytes: 1000, maxItemsPerTool: 10 },
          }),
        ),
      ).toBeInstanceOf(Error)
    })
    test('final deferred work expires original nominal lease INSIDE TX: no row, binding or generation survives', async () => {
      const factory = await setup(),
        f = factory({ leaseMs: 1500 }),
        key = 115000 + Math.floor(Math.random() * 10000),
        connection = database.connection
      await connection.sql.unsafe(
        `create function members.fam115_deferred() returns trigger language plpgsql as $$ begin perform pg_advisory_xact_lock(${key}); return null; end $$`,
      )
      await connection.sql.unsafe(
        `create constraint trigger zz_fam115_deferred after insert on members.creations deferrable initially deferred for each row execute function members.fam115_deferred()`,
      )
      const locker = await connection.sql.reserve()
      await locker.unsafe(`select pg_advisory_lock(${key})`)
      try {
        const pending = errorOf(f.service.reserve(f.command(f.input))),
          start = Date.now()
        let witnessed = false
        while (Date.now() - start < 1200) {
          const rows =
            await connection.sql`select 1 from pg_locks where locktype='advisory' and objid=${key}::oid and granted=false`
          if (rows.length) {
            witnessed = true
            break
          }
          await Bun.sleep(5)
        }
        expect(witnessed).toBe(true)
        // Controlled original clock, not a new/renewed authority. Release before SQL timeout;
        // only an in-TX final source assertion can prevent the old post-COMMIT 503 leak.
        f.advance(2000)
        await locker.unsafe(`select pg_advisory_unlock(${key})`)
        expect(await pending).toBeInstanceOf(CurrentLearningActorUnavailableError)
        expect(
          await db().select().from(creations).where(eq(creations.userId, f.actor.accountId)),
        ).toHaveLength(0)
        expect(
          await db()
            .select()
            .from(creationSubjectBindings)
            .where(eq(creationSubjectBindings.userId, f.actor.accountId)),
        ).toHaveLength(0)
        expect(
          await db().execute(
            sql`select 1 from members.creation_subject_generations where subject_id=${f.actor.accountId}::uuid`,
          ),
        ).toHaveLength(0)
      } finally {
        await locker.unsafe(`select pg_advisory_unlock_all()`)
        locker.release()
        await connection.sql.unsafe('drop trigger zz_fam115_deferred on members.creations')
        await connection.sql.unsafe('drop function members.fam115_deferred()')
      }
    })
  },
)
