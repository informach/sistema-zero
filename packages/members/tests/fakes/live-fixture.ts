import { randomUUID } from 'node:crypto'
import { LIVE_RECORDING_TERMS_VERSION } from '@sistemazero/core/live'
import { LiveService, type LiveServiceOptions } from '../../src/application/live/live.service'
import type { LiveRepository } from '../../src/domain/ports/live-repository.port'
import { InMemoryLiveCourses, InMemoryLiveRepository } from './live-in-memory'
import { liveParentActor, liveParentAuthorityFixture } from './live-parent-authority'

export async function liveFixture(
  repository: LiveRepository = new InMemoryLiveRepository(),
  options: LiveServiceOptions = {},
  /** On a real database: persists the course and its authoring parents. */
  persistCourse?: ConstructorParameters<typeof InMemoryLiveCourses>[0],
) {
  let now = new Date()
  const teacher = { id: randomUUID(), accountId: randomUUID(), name: 'Professora', staff: true }
  const child = { id: randomUUID(), accountId: randomUUID(), name: 'Criadora', staff: false }
  const deviceId = randomUUID()
  const parent = liveParentActor(child.accountId, randomUUID(), now)
  const sessions = new Map([[parent.id, parent.sessionId!]])
  const guardians = new Map([[parent.id, new Set([child.id])]])
  const courses = new InMemoryLiveCourses(persistCourse)
  const { course, lessons } = courses.add({ lessons: 1 })
  const block = courses.addStudioBlock(course.id, lessons[0]!.id)
  const live = new LiveService(
    repository,
    () => now,
    {
      assertOwnership: async () => ({ name: child.name }),
    },
    {
      mediaReady: true,
      courses,
      parentAuthority: liveParentAuthorityFixture(() => now, sessions, guardians),
      ...options,
    },
  )
  const {
    cohort,
    sessions: [session],
  } = await live.createCohort(teacher, course.id, {
    title: 'Turma',
    timeZone: 'America/Sao_Paulo',
    capacity: 8,
    accessDays: 30,
    teacherIds: [teacher.id],
    // A gravação só liga com política e autorização de cada família (Etapa 4).
    recordingPolicy: { purpose: 'cohort_replay', retentionDays: 30 },
    schedule: [
      {
        startsAt: new Date(now.getTime() - 60_000).toISOString(),
        endsAt: new Date(now.getTime() + 3_600_000).toISOString(),
      },
    ],
  })
  await live.updateCohort({ ...teacher, admin: true }, cohort.id, { status: 'open' })
  const enrollment = await live.enroll(teacher, cohort.id, {
    accountId: child.accountId,
    learnerId: child.id,
    learnerName: child.name,
  })
  await live.decideRecordingConsent(parent, enrollment.id, {
    granted: true,
    termsVersion: LIVE_RECORDING_TERMS_VERSION,
    policy: { purpose: 'cohort_replay', retentionDays: 30 },
  })
  async function control(command: Parameters<LiveService['control']>[3]) {
    const room = await live.room(teacher, session!.id)
    return live.control(teacher, session!.id, room.occurrence!.version, command)
  }
  async function start() {
    await control({ kind: 'start' })
    await live.join(child, session!.id, { deviceId, takeover: false })
    await control({ kind: 'admit', learnerId: child.id })
  }
  return {
    repository,
    courses,
    course,
    lesson: lessons[0]!,
    block,
    teacher,
    child,
    parent,
    enrollment,
    sessions,
    guardians,
    deviceId,
    live,
    cohort,
    session: session!,
    control,
    start,
    clock: () => now,
    advance(ms: number) {
      now = new Date(now.getTime() + ms)
    },
  }
}
