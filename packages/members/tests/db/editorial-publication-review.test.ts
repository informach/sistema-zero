/** Actual PostgreSQL, Drizzle content/editorial stores and application services.
 * Operator identities are application fixtures; no Auth or deployment acceptance is claimed. */
import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { QUALIFICATION_CHECKS } from '@sistemazero/core/editorial'
import { ActivityAuthoringService } from '../../src/application/activity-library/activity-authoring.service'
import { ActivityLibraryAdminService } from '../../src/application/activity-library/activity-library-admin.service'
import { CourseAdminService } from '../../src/application/content-admin/content-admin.service'
import { EditorialService } from '../../src/application/editorial/editorial.service'
import { DrizzleActivityLibraryRepository } from '../../src/infrastructure/persistence/drizzle/activity-library.repository'
import { DrizzleContentAdminRepository } from '../../src/infrastructure/persistence/drizzle/content-admin.repository'
import { DrizzleCourseRepository } from '../../src/infrastructure/persistence/drizzle/course.repository'
import {
  DrizzleEditorialRepository,
  DrizzleEditorialTargetStatus,
} from '../../src/infrastructure/persistence/drizzle/editorial.repository'
import { courses, lessons, modules } from '../../src/infrastructure/persistence/drizzle/schema'
import { activityLibraryFixture } from '../support/activity-library-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

describe.skipIf(!accessRightsDatabaseUrl)('editorial publication transaction review', () => {
  test('publishing and removing a required check cannot both commit', async () => {
    const database = await openAccessRightsDatabase()
    const gate = Math.floor(Math.random() * 900000000) + 100000000
    const blocker = await database.connection.sql.reserve()
    let locked = false
    let publishing: Promise<unknown> | undefined, removing: Promise<unknown> | undefined
    try {
      const db = database.connection.db,
        courseId = randomUUID(),
        moduleId = randomUUID(),
        now = new Date()
      await db.insert(courses).values({
        id: courseId,
        slug: `publication-${courseId}`,
        title: 'Publication fixture',
        status: 'draft',
        audience: 'adult',
        modality: 'recorded',
        learner: 'child',
        careerSlot: null,
        journeyRole: 'reward',
        workloadHours: 1,
        sequentialLock: false,
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(modules).values({
        id: moduleId,
        courseId,
        title: 'Module',
        sortOrder: 0,
        createdAt: now,
        updatedAt: now,
      })
      await db.insert(lessons).values({
        id: randomUUID(),
        moduleId,
        courseId,
        slug: 'lesson',
        title: 'Lesson',
        sortOrder: 0,
        isPublished: true,
        createdAt: now,
        updatedAt: now,
      })
      const actor = { userId: randomUUID(), name: 'Author fixture', role: 'admin' },
        reviewer = { userId: randomUUID(), name: 'Reviewer fixture', role: 'staff' },
        editorial = new EditorialService(new DrizzleEditorialRepository(db), {
          targets: new DrizzleEditorialTargetStatus(db),
        })
      const item = await editorial.create(actor, {
        kind: 'curso',
        title: 'Publication fixture',
        author: { userId: actor.userId, name: actor.name },
        target: { kind: 'course', id: courseId },
      })
      for (const check of QUALIFICATION_CHECKS.curso)
        await editorial.setCheck(
          check.key === 'revisao_final' ? reviewer : actor,
          item.id,
          check.key,
          { done: true },
        )
      const content = new DrizzleContentAdminRepository(db),
        catalogue = new DrizzleCourseRepository(db),
        admin = new CourseAdminService(content, catalogue, async () => false, editorial),
        course = await catalogue.findCourseById(courseId)
      if (!course) throw Error('course fixture missing')
      const name = `editorial_pause_${courseId.replaceAll('-', '')}`
      await database.connection.sql.unsafe(
        `create function members.${name}() returns trigger language plpgsql as $$ begin if new.id='${courseId}'::uuid and new.status='published' then perform pg_advisory_xact_lock(${gate}::bigint); end if; return new; end $$`,
      )
      await database.connection.sql.unsafe(
        `create trigger ${name} before update on members.courses for each row execute function members.${name}()`,
      )
      await blocker`select pg_advisory_lock(${gate}::bigint)`
      locked = true
      publishing = admin.update(courseId, { ...course, salesPageUrl: null, status: 'published' })
      // Keep rejection handled from the moment the concurrent operation starts.
      const publicationResult = publishing.then(
        (value) => ({ state: 'accepted' as const, value }),
        (error: unknown) => ({ state: 'rejected' as const, error }),
      )
      let publisherPid: number | null = null
      for (let i = 0; i < 200; i++) {
        const [row] = await database.connection.sql<
          { pid: number }[]
        >`select pid from pg_locks where locktype='advisory' and classid=0 and objid=${gate}::oid and not granted`
        if (row) {
          publisherPid = row.pid
          break
        }
        await Bun.sleep(5)
      }
      expect(publisherPid).not.toBeNull()
      let removed = false
      removing = editorial.setCheck(actor, item.id, 'materiais', { done: false })
      const removalResult = removing.then(
        (value) => {
          removed = true
          return { state: 'accepted' as const, value }
        },
        (error: unknown) => {
          removed = true
          return { state: 'rejected' as const, error }
        },
      )
      // Either removal commits first, or PostgreSQL proves it is blocked behind the publisher.
      let observed = false
      for (let i = 0; i < 200; i++) {
        const [row] = await database.connection.sql<
          { blocked: boolean }[]
        >`select exists(select 1 from pg_stat_activity where ${publisherPid}::int=any(pg_blocking_pids(pid))) as blocked`
        if (removed || row?.blocked) {
          observed = true
          break
        }
        await Bun.sleep(5)
      }
      expect(observed).toBe(true)
      await blocker`select pg_advisory_unlock(${gate}::bigint)`
      locked = false
      const [publication, removal] = await Promise.all([publicationResult, removalResult])
      const fresh = await editorial.get(item.id),
        published = await catalogue.findCourseById(courseId)
      expect({ publication: publication.state, removal: removal.state }).not.toEqual({
        publication: 'accepted',
        removal: 'accepted',
      })
      if (publication.state === 'accepted') {
        expect(published?.status).toBe('published')
        expect(fresh.stage).toBe('publicado')
        expect(fresh.checks.some((check) => check.key === 'materiais')).toBe(true)
      } else expect(published?.status).toBe('draft')
    } finally {
      if (locked) await blocker`select pg_advisory_unlock(${gate}::bigint)`
      blocker.release()
      await Promise.allSettled([publishing, removing])
      await database.close()
    }
  }, 30000)
  test('metadata invalidation and native activity/library publishers use the same qualification boundary', async () => {
    const database = await openAccessRightsDatabase()
    try {
      const db = database.connection.db,
        author = { userId: randomUUID(), name: 'Author review fixture', role: 'admin' },
        reviewer = { userId: randomUUID(), name: 'Reviewer review fixture', role: 'staff' },
        editorial = new EditorialService(new DrizzleEditorialRepository(db))
      const item = await editorial.create(author, {
        kind: 'curso',
        title: 'Target invalidation',
        target: { kind: 'course', id: randomUUID() },
        author: { userId: author.userId, name: author.name },
      })
      for (const check of QUALIFICATION_CHECKS.curso)
        await editorial.setCheck(
          check.key === 'revisao_final' ? reviewer : author,
          item.id,
          check.key,
          { done: true },
        )
      const before = await editorial.get(item.id)
      const withoutAuthor = await editorial.update(author, item.id, {
        version: before.version,
        author: null,
      })
      expect(withoutAuthor.checks.some((check) => check.key === 'revisao_final')).toBe(false)
      const retargeted = await editorial.update(author, item.id, {
        version: withoutAuthor.version,
        target: { kind: 'course', id: randomUUID() },
      })
      expect(retargeted.checks).toEqual([])
      const repo = new DrizzleActivityLibraryRepository(db, () => new Date()),
        fixture = activityLibraryFixture(repo, {
          author: author.userId,
          reviewer: reviewer.userId,
        }),
        library = await fixture.library(),
        approved = await fixture.approvedPreview(library)
      const activityItem = await editorial.create(author, {
        kind: 'atividade',
        title: 'Activity publication',
        target: { kind: 'activity', id: approved.draft.activityId, parentId: library.id },
        author: { userId: author.userId, name: author.name },
      })
      const authoring = new ActivityAuthoringService(repo),
        command = {
          requestId: randomUUID(),
          draftId: approved.draft.id,
          expectedVersion: approved.draft.version,
          expectedCurrentRevisionId: null,
          previewId: approved.preview.id,
          contentSha256: approved.preview.contentSha256,
          reviewId: approved.review.id,
        }
      expect(
        await authoring.publish(author.userId, command).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
      expect(await repo.listRevisions(approved.draft.activityId)).toEqual([])
      for (const check of QUALIFICATION_CHECKS.atividade)
        await editorial.setCheck(
          check.key === 'revisao_final' ? reviewer : author,
          activityItem.id,
          check.key,
          { done: true },
        )
      const revision = await authoring.publish(author.userId, command)
      expect((await editorial.get(activityItem.id)).stage).toBe('publicado')
      expect((await authoring.publish(author.userId, command)).id).toBe(revision.id)
      const libraryItem = await editorial.create(author, {
        kind: 'biblioteca',
        title: 'Library publication',
        target: { kind: 'library', id: library.id },
        author: { userId: author.userId, name: author.name },
      })
      const libraries = new ActivityLibraryAdminService(repo),
        stateCommand = {
          requestId: randomUUID(),
          libraryId: library.id,
          expectedVersion: library.version,
          action: 'publish',
        }
      expect(
        await libraries.changeState(author.userId, stateCommand).then(
          () => null,
          (error: unknown) => error,
        ),
      ).toMatchObject({ code: 'EDITORIAL_NOT_QUALIFIED' })
      expect((await repo.getLibrary(library.id))?.state).toBe('draft')
      for (const check of QUALIFICATION_CHECKS.biblioteca)
        await editorial.setCheck(
          check.key === 'revisao_final' ? reviewer : author,
          libraryItem.id,
          check.key,
          { done: true },
        )
      const published = await libraries.changeState(author.userId, stateCommand)
      expect(published.state).toBe('published')
      expect((await editorial.get(libraryItem.id)).stage).toBe('publicado')
      expect((await libraries.changeState(author.userId, stateCommand)).id).toBe(library.id)
    } finally {
      await database.close()
    }
  }, 30000)
})
