import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { LiveService } from '../../src/application/live/live.service'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { OwnRecordingProvider } from '../../src/infrastructure/live/own-recording.provider'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLiveRepository } from '../../src/infrastructure/persistence/drizzle/live.repository'
import {
  liveOccurrences,
  liveRecordingJobs,
} from '../../src/infrastructure/persistence/drizzle/schema'
import { InMemoryLiveCourses } from '../fakes/live-in-memory'
import { syntheticRecordingAdmission } from '../support/live-recording-admission-fixture'
import { persistLiveCourse } from './live-course-rows'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_live_test')
if (!databaseUrl)
  console.warn(
    '[tests/db] Postgres indisponível: remoção das gravações não verificada em banco real.',
  )
const token = 'private-recorder-test-token-at-least-32-characters'
const endsAt = '2026-11-07T18:00:00.000Z'
/** Fim do encontro + 30 dias da política. */
const retainUntil = '2026-12-07T18:00:00.000Z'

describe.skipIf(!databaseUrl)('Remoção das gravações vencidas no PostgreSQL', () => {
  let connection: DbConnection
  const liveCourses = new InMemoryLiveCourses((course, blocks) =>
    persistLiveCourse(connection, course, blocks),
  )
  beforeAll(() => {
    connection = createDbConnection(databaseUrl!)
  })
  afterAll(async () => {
    await connection?.close()
  })

  async function setup() {
    let now = new Date('2026-11-07T17:00:00.000Z')
    const repository = new DrizzleLiveRepository(connection.db)
    const service = new LiveService(
      repository,
      () => now,
      { assertOwnership: async () => ({ name: 'Criador' }) },
      { mediaReady: true, courses: liveCourses },
    )
    const actor: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Ana', staff: true }
    const { course } = liveCourses.add({ lessons: 1 })
    const { sessions } = await service.createCohort(actor, course.id, {
      title: 'Turma teste',
      timeZone: 'America/Sao_Paulo',
      capacity: 2,
      accessDays: 30,
      teacherIds: [actor.id],
      recordingPolicy: { purpose: 'cohort_replay', retentionDays: 30 },
      schedule: [{ startsAt: '2026-11-07T17:00:00.000Z', endsAt }],
    })
    const occurrenceId = sessions[0]!.occurrenceId
    await syntheticRecordingAdmission(repository, occurrenceId, now)
    await service.setRecordingState(occurrenceId, {
      state: 'recording',
      storageKey: `live/recordings/${occurrenceId}/job/1/replay.mp4`,
    })
    await service.setRecordingState(occurrenceId, { state: 'review' })
    await connection.db.insert(liveRecordingJobs).values({
      occurrenceId,
      jobId: randomUUID(),
      generation: 1,
      desiredState: 'stopped',
      confirmedState: 'review',
      leaseEndsAt: new Date(now),
      manifestKey: `live/recordings/${occurrenceId}/job/1/manifest.json`,
      replayKey: `live/recordings/${occurrenceId}/job/1/replay.mp4`,
      finishedAt: new Date(now),
    })
    return {
      service,
      repository,
      occurrenceId,
      clock: () => now,
      setTime: (date: string) => {
        now = new Date(date)
      },
    }
  }

  function recorder(status = 200) {
    const deletes: string[] = []
    const server = Bun.serve({
      port: 0,
      hostname: '127.0.0.1',
      fetch(request) {
        expect(request.headers.get('authorization')).toBe(`Bearer ${token}`)
        if (request.method === 'DELETE') deletes.push(new URL(request.url).pathname)
        return status === 200 ? Response.json({ deleted: 3 }) : new Response('x', { status })
      },
    })
    return { server, deletes, url: `http://127.0.0.1:${server.port}` }
  }

  const stored = async (occurrenceId: string) =>
    (
      await connection.db
        .select({ document: liveOccurrences.document })
        .from(liveOccurrences)
        .where(eq(liveOccurrences.id, occurrenceId))
    )[0]!.document.recording

  test('só a gravação vencida entra na fila; depois de apagada ela sai e os jobs perdem as chaves', async () => {
    const f = await setup()
    const r = recorder()
    try {
      const provider = new OwnRecordingProvider(
        connection.db,
        f.repository,
        f.service,
        { url: r.url, token },
        () => f.clock().getTime(),
      )
      f.setTime('2026-12-07T17:59:59.000Z')
      expect(await provider.duePurges()).not.toContain(f.occurrenceId)

      f.setTime(retainUntil)
      expect(await provider.duePurges()).toContain(f.occurrenceId)
      await provider.purgeOccurrence(f.occurrenceId)
      expect(r.deletes).toEqual([`/occurrences/${f.occurrenceId}/recordings`])
      const recording = await stored(f.occurrenceId)
      expect(recording.state).toBe('purged')
      expect(recording.storageKey).toBe(null)
      const [job] = await connection.db
        .select()
        .from(liveRecordingJobs)
        .where(eq(liveRecordingJobs.occurrenceId, f.occurrenceId))
      expect(job?.manifestKey ?? null).toBe(null)
      expect(job?.replayKey ?? null).toBe(null)
      expect(await provider.duePurges()).not.toContain(f.occurrenceId)
    } finally {
      r.server.stop(true)
    }
  })

  test('falha do gravador espaça a próxima tentativa (sai da fila até ela) e não marca nada como apagado', async () => {
    const f = await setup()
    const r = recorder(502)
    try {
      const provider = new OwnRecordingProvider(
        connection.db,
        f.repository,
        f.service,
        { url: r.url, token },
        () => f.clock().getTime(),
      )
      f.setTime(retainUntil)
      await provider.purgeOccurrence(f.occurrenceId)
      const recording = await stored(f.occurrenceId)
      expect(recording.state).toBe('review')
      expect(recording.storageKey).not.toBe(null)
      expect(recording.purge).toMatchObject({ storage: 'pending', attempts: 1 })
      expect(await provider.duePurges()).not.toContain(f.occurrenceId)
      f.setTime('2026-12-07T18:01:00.000Z')
      expect(await provider.duePurges()).toContain(f.occurrenceId)
    } finally {
      r.server.stop(true)
    }
  })

  test('vídeo do Vimeo: apagado pela porta configurada; sem ela fica pendente com o motivo', async () => {
    const f = await setup()
    await f.service.setRecordingVimeo(
      { id: randomUUID(), accountId: randomUUID(), name: 'Equipe', staff: true, admin: true },
      f.occurrenceId,
      {
        videoId: '123456',
        embedUrl: 'https://player.vimeo.com/video/123456?h=abc',
        status: 'ready',
      },
    )
    const r = recorder()
    const deletedVideos: string[] = []
    try {
      f.setTime(retainUntil)
      const withoutVimeo = new OwnRecordingProvider(
        connection.db,
        f.repository,
        f.service,
        { url: r.url, token },
        () => f.clock().getTime(),
      )
      await withoutVimeo.purgeOccurrence(f.occurrenceId)
      expect(await stored(f.occurrenceId)).toMatchObject({
        storageKey: null,
        purge: { storage: 'done', vimeo: 'pending', attempts: 1 },
      })
      expect((await stored(f.occurrenceId)).purge?.lastError).toContain('VIMEO_ACCESS_TOKEN')

      f.setTime('2026-12-07T19:00:00.000Z')
      const withVimeo = new OwnRecordingProvider(
        connection.db,
        f.repository,
        f.service,
        {
          url: r.url,
          token,
          vimeo: {
            deleteVideo: async (videoId) => {
              deletedVideos.push(videoId)
            },
          },
        },
        () => f.clock().getTime(),
      )
      await withVimeo.purgeOccurrence(f.occurrenceId)
      expect(deletedVideos).toEqual(['123456'])
      // O armazenamento já tinha saído: o gravador não é chamado de novo.
      expect(r.deletes).toHaveLength(1)
      expect(await stored(f.occurrenceId)).toMatchObject({
        state: 'purged',
        vimeo: null,
        purge: { storage: 'done', vimeo: 'done' },
      })
    } finally {
      r.server.stop(true)
    }
  })
})
