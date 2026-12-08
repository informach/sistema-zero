import { afterAll, beforeAll, describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LiveService } from '../../src/application/live/live.service'
import type { LiveActor } from '../../src/domain/ports/live-repository.port'
import {
  createDbConnection,
  type DbConnection,
} from '../../src/infrastructure/persistence/drizzle/db'
import { DrizzleLiveRepository } from '../../src/infrastructure/persistence/drizzle/live.repository'
import { readLiveMediatedSections } from '../../src/infrastructure/persistence/drizzle/live-mediation-store'
import { InMemoryLiveCourses } from '../fakes/live-in-memory'
import { persistLiveCourse } from './live-course-rows'
import { prepareTestDatabase } from './test-database'

const databaseUrl = await prepareTestDatabase('sistemazero_live_test')
if (!databaseUrl)
  console.warn('[tests/db] Postgres indisponível: instrução mediada não verificada em banco real.')

describe.skipIf(!databaseUrl)('Instrução mediada no encontro ao vivo (PostgreSQL)', () => {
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

  test('só as partes abertas depois de a criança entrar contam; outra criança, nenhuma', async () => {
    let now = new Date('2026-11-07T17:00:00.000Z')
    const live = new LiveService(
      new DrizzleLiveRepository(connection.db),
      () => now,
      { assertOwnership: async () => ({ name: 'Bia' }) },
      { mediaReady: true, courses: liveCourses },
    )
    const admin: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Ana',
      staff: true,
      admin: true,
    }
    const bia: LiveActor = { id: randomUUID(), accountId: randomUUID(), name: 'Bia', staff: false }
    const { course, lessons } = liveCourses.add({ lessons: 1, sections: 3 })
    const [first, second] = lessons[0]!.sectionIds as [string, string, string]
    const { cohort, sessions } = await live.createCohort(admin, course.id, {
      title: 'Turma mediada',
      timeZone: 'America/Sao_Paulo',
      capacity: 4,
      accessDays: 30,
      teacherIds: [admin.id],
      deliveryMode: 'onsite',
      schedule: [{ startsAt: now.toISOString(), endsAt: '2026-11-07T18:00:00.000Z' }],
    })
    await live.updateCohort(admin, cohort.id, { status: 'open' })
    await live.enroll(admin, cohort.id, {
      accountId: bia.accountId,
      learnerId: bia.id,
      learnerName: 'Bia',
    })
    const session = sessions[0]!
    await live.control(admin, session.id, undefined, { kind: 'start' })
    now = new Date('2026-11-07T17:05:00.000Z')
    const device = randomUUID()
    await live.join(bia, session.id, { deviceId: device, takeover: false })
    await live.control(admin, session.id, undefined, { kind: 'admit', learnerId: bia.id })
    now = new Date('2026-11-07T17:10:00.000Z')
    await live.control(admin, session.id, undefined, { kind: 'open-section', sectionId: second })
    const mediated = await connection.db.transaction((tx) =>
      readLiveMediatedSections(tx, bia.id, lessons[0]!.id),
    )
    expect([...mediated]).toEqual([second])
    expect(mediated.has(first)).toBe(false)
    const other = await connection.db.transaction((tx) =>
      readLiveMediatedSections(tx, randomUUID(), lessons[0]!.id),
    )
    expect(other.size).toBe(0)
  })

  test('turma de curso gravado marcado: a sala abre a parte e ela conta como instrução mediada', async () => {
    let now = new Date('2026-11-08T17:00:00.000Z')
    const live = new LiveService(
      new DrizzleLiveRepository(connection.db),
      () => now,
      { assertOwnership: async () => ({ name: 'Caio' }) },
      { mediaReady: true, courses: liveCourses },
    )
    const admin: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Ana',
      staff: true,
      admin: true,
    }
    const caio: LiveActor = {
      id: randomUUID(),
      accountId: randomUUID(),
      name: 'Caio',
      staff: false,
    }
    const { course, lessons } = liveCourses.add({
      lessons: 3,
      sections: 3,
      modality: 'recorded',
      liveCohortEligible: true,
    })
    const lesson = lessons[2]!
    const { cohort, sessions } = await live.createCohort(admin, course.id, {
      title: 'Turma do gravado',
      timeZone: 'America/Sao_Paulo',
      capacity: 4,
      accessDays: 30,
      teacherIds: [admin.id],
      deliveryMode: 'onsite',
      schedule: [
        { startsAt: now.toISOString(), endsAt: '2026-11-08T18:00:00.000Z', lessonId: lesson.id },
      ],
    })
    await live.updateCohort(admin, cohort.id, { status: 'open' })
    await live.enroll(admin, cohort.id, {
      accountId: caio.accountId,
      learnerId: caio.id,
      learnerName: 'Caio',
    })
    const session = sessions[0]!
    await live.control(admin, session.id, undefined, { kind: 'start' })
    now = new Date('2026-11-08T17:05:00.000Z')
    await live.join(caio, session.id, { deviceId: randomUUID(), takeover: false })
    await live.control(admin, session.id, undefined, { kind: 'admit', learnerId: caio.id })
    now = new Date('2026-11-08T17:10:00.000Z')
    const third = lesson.sectionIds[2]!
    await live.control(admin, session.id, undefined, { kind: 'open-section', sectionId: third })
    const mediated = await connection.db.transaction((tx) =>
      readLiveMediatedSections(tx, caio.id, lesson.id),
    )
    expect([...mediated]).toEqual([third])
  }, 30_000)
})
