import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { LIVE_RECORDING_TERMS_VERSION } from '@sistemazero/core/live'
import { eq } from 'drizzle-orm'
import { LiveUnavailableError } from '../../src/domain/live/live.errors'
import { OwnRecordingProvider } from '../../src/infrastructure/live/own-recording.provider'
import { DrizzleLiveRepository } from '../../src/infrastructure/persistence/drizzle/live.repository'
import {
  courses,
  lessonBlocks,
  lessons,
  liveRecordingJobs,
  modules,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { liveFixture } from '../fakes/live-fixture'
import { accessRightsDatabaseUrl, openAccessRightsDatabase } from './access-rights-database'

const errorOf = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (error: unknown) => error,
  )
describe.skipIf(!accessRightsDatabaseUrl)(
  'FAM117 recording transaction boundaries (owned GUID; recorder loopback)',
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
      const repository = new DrizzleLiveRepository(db())
      return liveFixture(repository, {}, async (course, blocks) => {
        await db().insert(courses).values({
          id: course.id,
          slug: course.slug,
          title: course.title,
          audience: course.audience,
          version: 1,
          status: 'published',
          modality: 'live',
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        await db().insert(modules).values({
          id: course.id,
          courseId: course.id,
          title: 'Oficina',
          sortOrder: 0,
          createdAt: new Date(),
          updatedAt: new Date(),
        })
        for (const [order, lesson] of course.lessons.entries())
          await db()
            .insert(lessons)
            .values({
              id: lesson.id,
              courseId: course.id,
              moduleId: course.id,
              slug: `lesson-${lesson.id}`,
              title: lesson.title,
              sortOrder: order,
              isPublished: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            })
        for (const block of blocks)
          await db()
            .insert(lessonBlocks)
            .values({
              id: block.blockId,
              lessonId: block.lessonId,
              kind: 'studio',
              sortOrder: 0,
              content: { kind: 'studio', initialProject: block.initialProject },
            })
      })
    }
    async function witness(query: () => Promise<boolean>) {
      const until = Date.now() + 1500
      while (Date.now() < until) {
        if (await query()) return true
        await Bun.sleep(5)
      }
      return false
    }
    test('a late deferred writer is flushed before the final original-window guard and fully rolls back', async () => {
      const f = await setup(),
        key = 710117,
        before = (await f.repository.findByEnrollment(f.enrollment.id))!.enrollments[0]!
          .recordingConsent
      await database.connection.sql.unsafe(
        `create function members.fam117_deferred() returns trigger language plpgsql as $$ begin if new.id = '${f.enrollment.id}'::uuid then perform pg_advisory_xact_lock(${key}); end if; return new; end $$`,
      )
      await database.connection.sql.unsafe(
        'create constraint trigger zz_fam117_deferred after insert or update on members.live_enrollments deferrable initially deferred for each row execute function members.fam117_deferred()',
      )
      try {
        await database.connection.sql.begin(async (locker) => {
          await locker`select pg_advisory_xact_lock(${key})`
          const actor = { ...f.parent, sessionExpiresAt: new Date(Date.now() + 1000).toISOString() }
          const outcome = errorOf(
            f.live.decideRecordingConsent(actor, f.enrollment.id, {
              granted: false,
              termsVersion: LIVE_RECORDING_TERMS_VERSION,
              policy: { purpose: 'cohort_replay', retentionDays: 30 },
            }),
          )
          expect(
            await witness(async () => {
              const [row] = await database.connection
                .sql`select exists(select 1 from pg_locks where locktype='advisory' and objid=${key}::oid and not granted) as waiting`
              return row?.waiting === true
            }),
          ).toBe(true)
          expect(await outcome).toBeInstanceOf(LiveUnavailableError)
        })
        expect(
          (await f.repository.findByEnrollment(f.enrollment.id))!.enrollments[0]!.recordingConsent,
        ).toEqual(before)
      } finally {
        await database.connection.sql.unsafe(
          'drop trigger zz_fam117_deferred on members.live_enrollments',
        )
        await database.connection.sql.unsafe('drop function members.fam117_deferred()')
      }
    })
    test('resume that waited across withdrawal cannot allocate a later recording command', async () => {
      const f = await setup(),
        commands: string[] = []
      await f.start()
      const recorder = Bun.serve({
        port: 0,
        hostname: '127.0.0.1',
        async fetch(request) {
          const value: unknown = await request.json()
          if (
            typeof value !== 'object' ||
            value === null ||
            !('desiredState' in value) ||
            typeof value.desiredState !== 'string'
          )
            return new Response(null, { status: 400 })
          commands.push(value.desiredState)
          return Response.json({ ...value, captureStopped: true, state: 'paused' })
        },
      })
      const provider = new OwnRecordingProvider(db(), f.repository, f.live, {
        url: `http://127.0.0.1:${recorder.port}`,
        token: 'synthetic-no-real-recorder-token-117',
      })
      let resumed: Promise<unknown> | undefined
      try {
        await database.connection.sql.begin(async (blocker) => {
          await blocker`lock table members.live_workspaces in access exclusive mode`
          resumed = errorOf(provider.command(f.teacher, f.session.id, 'resume'))
          expect(
            await witness(async () => {
              const [row] = await database.connection
                .sql`select exists(select 1 from pg_locks where relation='members.live_workspaces'::regclass and mode='AccessShareLock' and not granted) as waiting`
              return row?.waiting === true
            }),
          ).toBe(true)
          await f.live.decideRecordingConsent(f.parent, f.enrollment.id, {
            granted: false,
            termsVersion: LIVE_RECORDING_TERMS_VERSION,
            policy: { purpose: 'cohort_replay', retentionDays: 30 },
          })
          await provider.command(f.teacher, f.session.id, 'stop')
          // Release before awaiting resume; the promise remains original, without polling to repair it.
        })
        // Both commands run against the same durable frontier; wait for the original resume to finish.
        expect(await resumed).toBeNull()
        expect(commands).toEqual(['stopped', 'stopped'])
        const [job] = await db()
          .select()
          .from(liveRecordingJobs)
          .where(eq(liveRecordingJobs.occurrenceId, f.session.occurrenceId))
        expect(job?.desiredState).toBe('stopped')
        expect(job?.commandVersion).toBe(2)
      } finally {
        await recorder.stop(true)
      }
    })
    test('the original policy snapshot is durable before the first recorder POST', async () => {
      const f = await setup()
      await f.start()
      let observed = false
      const recorder = Bun.serve({
        port: 0,
        hostname: '127.0.0.1',
        async fetch(request) {
          const value: unknown = await request.json()
          if (typeof value !== 'object' || value === null)
            return new Response(null, { status: 400 })
          const aggregate = await f.repository.findRoom({ sessionId: f.session.id })
          const recording = aggregate?.occurrences[0]?.recording
          observed =
            !!recording?.policySnapshot &&
            recording.retainUntil === recording.policySnapshot.retainUntil
          return Response.json({ ...value, captureStopped: false, state: 'recording' })
        },
      })
      try {
        const provider = new OwnRecordingProvider(db(), f.repository, f.live, {
          url: `http://127.0.0.1:${recorder.port}`,
          token: 'synthetic-no-real-recorder-token-117',
        })
        await provider.command(f.teacher, f.session.id, 'resume')
        expect(observed).toBe(true)
      } finally {
        await recorder.stop(true)
      }
    })
  },
)
