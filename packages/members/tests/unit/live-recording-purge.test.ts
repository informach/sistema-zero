import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { LiveCreateCohort } from '@sistemazero/core/live'
import { LiveService } from '../../src/application/live/live.service'
import { LiveNotFoundError } from '../../src/domain/live/live.errors'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import { liveCurrentActorsFixture, liveReplayActor } from '../fakes/live-current-actors'
import { InMemoryLiveCourses, InMemoryLiveRepository } from '../fakes/live-in-memory'
import { syntheticRecordingAdmission } from '../support/live-recording-admission-fixture'

const admin: LiveActor = {
  id: randomUUID(),
  accountId: randomUUID(),
  name: 'Clara',
  staff: true,
  admin: true,
}
const ana: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Ana', staff: true }
const startsAt = '2026-12-10T14:00:00.000Z'
const endsAt = '2026-12-10T15:00:00.000Z'
/** Fim do encontro + 30 dias da política. */
const retainUntil = '2027-01-09T15:00:00.000Z'
const base: LiveCreateCohort = {
  title: 'Turma de quinta',
  timeZone: 'America/Sao_Paulo',
  capacity: 8,
  accessDays: 60,
  teacherIds: [ana.id],
  schedule: [{ startsAt, endsAt }],
  recordingPolicy: { purpose: 'cohort_replay', retentionDays: 30 },
}
const rejection = (operation: Promise<unknown>) =>
  operation.then(
    () => null,
    (error) => error,
  )

async function setup() {
  let now = new Date(startsAt)
  const repository = new InMemoryLiveRepository()
  const courses = new InMemoryLiveCourses()
  const { course } = courses.add({ lessons: 1, sections: 2, audience: 'kids' })
  const live = new LiveService(
    repository,
    () => now,
    { assertOwnership: async () => ({ name: 'Bia' }) },
    {
      mediaReady: true,
      courses,
      currentActors: liveCurrentActorsFixture(() => now, new Map([[ana.id, 'staff']])),
    },
  )
  const { cohort, sessions } = await live.createCohort(admin, course.id, base)
  await live.updateCohort(admin, cohort.id, { status: 'open' })
  const session = sessions[0]!
  const occurrenceId = session.occurrenceId
  const storageKey = `live/recordings/${occurrenceId}/job/1/replay.mp4`
  await syntheticRecordingAdmission(repository, occurrenceId, now)
  await live.setRecordingState(occurrenceId, { state: 'recording', storageKey })
  await live.setRecordingState(occurrenceId, { state: 'review' })
  return {
    live,
    session,
    occurrenceId,
    setTime: (date: string) => {
      now = new Date(date)
    },
  }
}

const done = { storageDeleted: true, vimeoDeleted: true, error: null }

describe('gravação apagada depois do prazo (proposta Família, Etapa 4, pendência do 4C)', () => {
  test('antes do prazo nada muda, mesmo que a remoção seja chamada', async () => {
    const f = await setup()
    const recording = await f.live.recordRecordingPurge(f.occurrenceId, done)
    expect(recording.state).toBe('review')
    expect(recording.storageKey).not.toBe(null)
    expect(recording.purge).toBeUndefined()
  })

  test('vencida e apagada: estado final, sem arquivo e sem replay para ninguém', async () => {
    const f = await setup()
    f.setTime(retainUntil)
    const recording = await f.live.recordRecordingPurge(f.occurrenceId, done)
    expect(recording.state).toBe('purged')
    expect(recording.storageKey).toBe(null)
    expect(recording.published).toBe(false)
    expect(recording.purge).toMatchObject({
      storage: 'done',
      vimeo: 'none',
      lastError: null,
      purgedAt: retainUntil,
    })
    expect(
      await rejection(f.live.recording(liveReplayActor(ana, 'adult_account'), f.session.id)),
    ).toBeInstanceOf(LiveNotFoundError)
    // Repetir não muda nada (idempotente).
    expect((await f.live.recordRecordingPurge(f.occurrenceId, done)).purge?.purgedAt).toBe(
      retainUntil,
    )
  })

  test('um evento atrasado do gravador não traz a gravação de volta', async () => {
    const f = await setup()
    f.setTime(retainUntil)
    await f.live.recordRecordingPurge(f.occurrenceId, done)
    const late = await f.live.setRecordingState(f.occurrenceId, {
      state: 'review',
      storageKey: `live/recordings/${f.occurrenceId}/job/2/replay.mp4`,
    })
    expect(late.state).toBe('purged')
    expect(late.storageKey).toBe(null)
  })

  test('falha no armazenamento: conta a tentativa, espaça a próxima e nada é dado como apagado', async () => {
    const f = await setup()
    f.setTime(retainUntil)
    const failed = await f.live.recordRecordingPurge(f.occurrenceId, {
      storageDeleted: false,
      vimeoDeleted: false,
      error: 'O gravador recusou apagar os arquivos (502).',
    })
    expect(failed.state).toBe('review')
    expect(failed.storageKey).not.toBe(null)
    expect(failed.purge).toMatchObject({
      storage: 'pending',
      attempts: 1,
      lastError: 'O gravador recusou apagar os arquivos (502).',
      nextAttemptAt: '2027-01-09T15:01:00.000Z',
    })
  })

  test('vídeo no Vimeo sem credencial: o armazenamento sai e o Vimeo fica pendente com o motivo', async () => {
    const f = await setup()
    await f.live.setRecordingVimeo(admin, f.occurrenceId, {
      videoId: '987654',
      embedUrl: 'https://player.vimeo.com/video/987654?h=abc123',
      status: 'ready',
    })
    f.setTime(retainUntil)
    const partial = await f.live.recordRecordingPurge(f.occurrenceId, {
      storageDeleted: true,
      vimeoDeleted: false,
      error:
        'Falta a credencial do Vimeo no members (VIMEO_ACCESS_TOKEN) para apagar o vídeo publicado.',
    })
    expect(partial.state).not.toBe('purged')
    expect(partial.storageKey).toBe(null)
    expect(partial.vimeo?.videoId).toBe('987654')
    expect(partial.purge).toMatchObject({ storage: 'done', vimeo: 'pending', attempts: 1 })

    f.setTime('2027-01-09T16:00:00.000Z')
    const finished = await f.live.recordRecordingPurge(f.occurrenceId, done)
    expect(finished.state).toBe('purged')
    expect(finished.vimeo).toBe(null)
    expect(finished.purge).toMatchObject({ storage: 'done', vimeo: 'done', lastError: null })
  })
})
